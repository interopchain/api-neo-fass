const PROFILE_URL =
  'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRIndividuo-1.0';

const EXTENSIONS = {
  registerQuality:
    'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRQualidadeCadastroIndividuo-1.0',

  parents:
    'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRParentesIndividuo-1.0',

  raceEthnicity:
    'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRRacaCorEtnia-1.0',

  birthCity:
    'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRMunicipio-1.0',

  birthCountry:
    'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRPais-1.0',

  nationality:
    'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRNacionalidade',

  protectedPerson:
    'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRIndividuoProtegido-1.0',

  naturalization:
    'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRNaturalizacao-1.0',
};
const CPF_SYSTEM = 'http://terminology.hl7.org/CodeSystem/v2-0203';
const CPF_CODE = 'TAX';

class BRIndividuoValidator {
  validate(patient) {
    const errors = [];

    if (!patient || typeof patient !== 'object') {
      throw new Error('Patient inválido.');
    }
    this.validateIdentifiers(patient, errors);
    this.validateAddresses(patient, errors);
    this.validateResourceType(patient, errors);
    this.validateProfile(patient, errors);
    this.validateExtensions(patient, errors);
    this.validateActive(patient, errors);
    this.validateGender(patient, errors);
    this.validateBirthDate(patient, errors);
    this.validateForbiddenFields(patient, errors);

    if (errors.length > 0) {
      const error = new Error(
        `Patient não atende ao perfil BRIndividuo-1.0:\n- ${errors.join(
          '\n- '
        )}`
      );

      error.statusCode = 400;
      throw error;
    }

    return true;
  }
  validateIdentifiers(patient, errors) {
    if (patient.identifier === undefined) return;

    if (!Array.isArray(patient.identifier)) {
      errors.push('identifier deve ser um array.');
      return;
    }

    patient.identifier.forEach((identifier, index) => {
      const path = `identifier[${index}]`;

      if (!identifier.use) {
        errors.push(`${path}.use é obrigatório.`);
      }

      if (!identifier.value) {
        errors.push(`${path}.value é obrigatório.`);
      }

      if (identifier.system !== undefined) {
        errors.push(
          `${path}.system não é permitido pelo perfil BRDocumentoIndividuo.`
        );
      }

      if (!identifier.type) {
        errors.push(`${path}.type é obrigatório.`);
        return;
      }

      const codings = identifier.type.coding;

      if (!Array.isArray(codings) || codings.length !== 1) {
        errors.push(`${path}.type.coding deve possuir exatamente um elemento.`);
        return;
      }

      const coding = codings[0];

      if (!coding.system) {
        errors.push(`${path}.type.coding.system é obrigatório.`);
      }

      if (!coding.code) {
        errors.push(`${path}.type.coding.code é obrigatório.`);
      }

      if (coding.display !== undefined) {
        errors.push(`${path}.type.coding.display não é permitido.`);
      }

      if (coding.userSelected !== undefined) {
        errors.push(`${path}.type.coding.userSelected não é permitido.`);
      }

      if (identifier.type.text !== undefined) {
        errors.push(`${path}.type.text não é permitido.`);
      }

      // Identificação específica de CPF
      if (
        coding.system === CPF_SYSTEM &&
        coding.code === CPF_CODE &&
        identifier.value
      ) {
        if (!this.isValidCPF(identifier.value)) {
          errors.push(`${path}.value não contém um CPF válido.`);
        }
      }

      if (identifier.assigner) {
        if (!identifier.assigner.display) {
          errors.push(
            `${path}.assigner.display é obrigatório quando assigner é informado.`
          );
        }

        if (
          identifier.assigner.reference !== undefined ||
          identifier.assigner.type !== undefined ||
          identifier.assigner.identifier !== undefined
        ) {
          errors.push(
            `${path}.assigner não permite reference, type ou identifier.`
          );
        }
      }
    });
  }

  validateAddresses(patient, errors) {
    if (patient.address === undefined) return;

    if (!Array.isArray(patient.address)) {
      errors.push('address deve ser uma lista.');
      return;
    }

    patient.address.forEach((address, index) => {
      const path = `address[${index}]`;

      if (!address.use) {
        errors.push(`${path}.use é obrigatório.`);
      }

      if (!address.type) {
        errors.push(`${path}.type é obrigatório.`);
      }

      if (address.text !== undefined) {
        errors.push(`${path}.text não é permitido.`);
      }

      if (address.district !== undefined) {
        errors.push(`${path}.district não é permitido.`);
      }

      if (address.country !== undefined) {
        errors.push(`${path}.country não é permitido.`);
      }

      if (!Array.isArray(address.line) || address.line.length === 0) {
        errors.push(`${path}.line deve possuir pelo menos um elemento.`);
      }

      if (!address.city) {
        errors.push(`${path}.city é obrigatório.`);
      }

      if (!address.state) {
        errors.push(`${path}.state é obrigatório.`);
      }

      if (!address.postalCode) {
        errors.push(`${path}.postalCode é obrigatório.`);
      } else if (!/^\d{5}-\d{3}$/.test(address.postalCode)) {
        errors.push(`${path}.postalCode deve utilizar a máscara XXXXX-XXX.`);
      }
    });
  }
  validateResourceType(patient, errors) {
    if (patient.resourceType !== 'Patient') {
      errors.push('resourceType deve ser Patient.');
    }
  }

  validateProfile(patient, errors) {
    if (!patient.meta?.profile?.includes(PROFILE_URL)) {
      errors.push(`meta.profile deve conter ${PROFILE_URL}.`);
    }
  }
  isValidCPF(cpf) {
    if (typeof cpf !== 'string') return false;

    const value = cpf.replace(/\D/g, '');

    if (!/^\d{11}$/.test(value)) return false;

    if (/^(\d)\1{10}$/.test(value)) return false;

    const calculateDigit = (numbers, weight) => {
      let sum = 0;

      for (let i = 0; i < numbers.length; i++) {
        sum += Number(numbers[i]) * (weight - i);
      }

      const remainder = (sum * 10) % 11;
      return remainder === 10 ? 0 : remainder;
    };

    const firstDigit = calculateDigit(value.substring(0, 9), 10);
    const secondDigit = calculateDigit(value.substring(0, 10), 11);

    return firstDigit === Number(value[9]) && secondDigit === Number(value[10]);
  }
  validateExtensions(patient, errors) {
    const extensions = patient.extension;

    if (!Array.isArray(extensions) || extensions.length === 0) {
      errors.push('extension deve possuir pelo menos um elemento.');
      return;
    }

    const count = (url) => extensions.filter((item) => item.url === url).length;

    const requiredExtensions = [
      {
        url: EXTENSIONS.birthCountry,
        name: 'birthCountry',
      },
    ];

    requiredExtensions.forEach(({ url, name }) => {
      if (count(url) !== 1) {
        errors.push(`extension ${name} é obrigatória e deve aparecer uma vez.`);
      }
    });

    const singleExtensions = [
      { url: EXTENSIONS.birthCity, name: 'birthCity' },
      { url: EXTENSIONS.nationality, name: 'Nationality' },
      { url: EXTENSIONS.protectedPerson, name: 'protectedPerson' },
      { url: EXTENSIONS.naturalization, name: 'naturalization' },
    ];

    singleExtensions.forEach(({ url, name }) => {
      if (count(url) > 1) {
        errors.push(`extension ${name} permite no máximo um elemento.`);
      }
    });

    this.validateNestedExtension(
      extensions,
      EXTENSIONS.parents,
      ['relationship', 'parent'],
      'parents',
      errors
    );

    this.validateNestedExtension(
      extensions,
      EXTENSIONS.raceEthnicity,
      ['race'],
      'raceEthnicity',
      errors
    );

    // O slicing é aberto: outras extensões também são permitidas.
  }

  validateNestedExtension(extensions, url, requiredChildren, name, errors) {
    const items = extensions.filter((item) => item.url === url);

    items.forEach((item, index) => {
      if (!Array.isArray(item.extension)) {
        errors.push(
          `extension ${name}[${index}] deve possuir extension interna.`
        );
        return;
      }

      requiredChildren.forEach((childUrl) => {
        const count = item.extension.filter(
          (child) => child.url === childUrl
        ).length;

        if (count < 1) {
          errors.push(
            `extension ${name}[${index}] deve possuir a extensão ${childUrl}.`
          );
        }
      });
    });
  }

  validateActive(patient, errors) {
    if (typeof patient.active !== 'boolean') {
      errors.push('active é obrigatório e deve ser booleano.');
    }
  }

  validateGender(patient, errors) {
    const validGenders = ['male', 'female', 'other', 'unknown'];

    if (!patient.gender) {
      errors.push('gender é obrigatório.');
      return;
    }

    if (!validGenders.includes(patient.gender)) {
      errors.push('gender deve ser male, female, other ou unknown.');
    }
  }

  validateBirthDate(patient, errors) {
    if (!patient.birthDate) {
      errors.push('birthDate é obrigatório.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(patient.birthDate)) {
      errors.push('birthDate deve estar no formato YYYY-MM-DD.');
      return;
    }

    const date = new Date(`${patient.birthDate}T00:00:00`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().substring(0, 10) !== patient.birthDate
    ) {
      errors.push('birthDate não representa uma data válida.');
    }
  }

  validateForbiddenFields(patient, errors) {
    const forbidden = [
      'maritalStatus',
      'multipleBirthBoolean',
      'multipleBirthInteger',
      'photo',
      'contact',
      'communication',
      'generalPractitioner',
      'managingOrganization',
      'link',
    ];

    forbidden.forEach((field) => {
      if (patient[field] !== undefined && patient[field] !== null) {
        errors.push(`${field} não é permitido pelo perfil.`);
      }
    });
  }
}

module.exports = new BRIndividuoValidator();
