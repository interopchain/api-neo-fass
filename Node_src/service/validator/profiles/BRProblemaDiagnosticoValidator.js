const PROFILE_URL =
  'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRProblemaDiagnostico';

class BRProblemaDiagnosticoValidator {
  validate(condition) {
    const errors = [];

    if (!condition || typeof condition !== 'object') {
      throw new Error('Condition inválido.');
    }

    this.validateResourceType(condition, errors);
    this.validateProfile(condition, errors);
    this.validateForbiddenFields(condition, errors);
    this.validateClinicalStatus(condition, errors);
    this.validateCategory(condition, errors);
    this.validateCode(condition, errors);
    this.validateSubject(condition, errors);
    this.validateNote(condition, errors);

    if (errors.length > 0) {
      const error = new Error(
        `Condition não atende ao perfil BRProblemaDiagnostico:\n- ${errors.join(
          '\n- '
        )}`
      );

      error.statusCode = 400;
      throw error;
    }

    return true;
  }

  validateResourceType(condition, errors) {
    if (condition.resourceType !== 'Condition') {
      errors.push('resourceType deve ser Condition.');
    }
  }

  validateProfile(condition, errors) {
    const profiles = condition.meta?.profile;

    if (!Array.isArray(profiles) || !profiles.includes(PROFILE_URL)) {
      errors.push(
        'meta.profile deve conter a URL do perfil BRProblemaDiagnostico.'
      );
    }
  }

  validateForbiddenFields(condition, errors) {
    const forbiddenFields = [
      'identifier',
      'verificationStatus',
      'severity',
      'bodySite',
      'encounter',
      'onsetDateTime',
      'onsetAge',
      'onsetPeriod',
      'onsetRange',
      'onsetString',
      'abatementDateTime',
      'abatementAge',
      'abatementPeriod',
      'abatementRange',
      'abatementString',
      'recordedDate',
      'recorder',
      'asserter',
      'stage',
      'evidence',
    ];

    forbiddenFields.forEach((field) => {
      if (condition[field] !== undefined && condition[field] !== null) {
        errors.push(`${field} não é permitido neste perfil.`);
      }
    });

    if (condition.clinicalStatus?.text !== undefined) {
      errors.push('clinicalStatus.text não é permitido.');
    }

    if (condition.code?.id !== undefined) {
      errors.push('code.id não é permitido.');
    }
  }

  validateCoding(coding, path, errors) {
    if (!coding || typeof coding !== 'object') {
      errors.push(`${path} é obrigatório.`);
      return;
    }

    if (!coding.system) {
      errors.push(`${path}.system é obrigatório.`);
    }

    if (!coding.code) {
      errors.push(`${path}.code é obrigatório.`);
    }

    if (coding.display !== undefined) {
      errors.push(`${path}.display não é permitido.`);
    }

    if (coding.userSelected !== undefined) {
      errors.push(`${path}.userSelected não é permitido.`);
    }

    if (coding.id !== undefined) {
      errors.push(`${path}.id não é permitido.`);
    }
  }

  validateClinicalStatus(condition, errors) {
    const clinicalStatus = condition.clinicalStatus;

    if (!clinicalStatus) {
      return;
    }

    if (
      !Array.isArray(clinicalStatus.coding) ||
      clinicalStatus.coding.length !== 1
    ) {
      errors.push('clinicalStatus deve possuir exatamente um elemento coding.');
      return;
    }

    this.validateCoding(
      clinicalStatus.coding[0],
      'clinicalStatus.coding',
      errors
    );
  }

  validateCategory(condition, errors) {
    const category = condition.category;

    if (category === undefined || category === null) {
      return;
    }

    if (!Array.isArray(category)) {
      errors.push('category deve ser um array.');
      return;
    }

    if (category.length > 1) {
      errors.push('category permite no máximo um elemento.');
    }
  }

  validateCode(condition, errors) {
    const code = condition.code;

    if (!code || typeof code !== 'object') {
      errors.push('code é obrigatório.');
      return;
    }

    if (!Array.isArray(code.coding) || code.coding.length !== 1) {
      errors.push('code deve possuir exatamente um elemento coding.');
      return;
    }

    this.validateCoding(code.coding[0], 'code.coding', errors);
  }

  validateSubject(condition, errors) {
    const subject = condition.subject;

    if (!subject || typeof subject !== 'object') {
      errors.push('subject é obrigatório.');
      return;
    }

    if (subject.reference !== undefined) {
      errors.push('subject.reference não é permitido.');
    }

    if (subject.type !== undefined) {
      errors.push('subject.type não é permitido.');
    }

    if (subject.display !== undefined) {
      errors.push('subject.display não é permitido.');
    }

    const identifier = subject.identifier;

    if (!identifier || typeof identifier !== 'object') {
      errors.push('subject.identifier é obrigatório.');
      return;
    }

    if (!identifier.system) {
      errors.push('subject.identifier.system é obrigatório.');
    }

    if (!identifier.value) {
      errors.push('subject.identifier.value é obrigatório.');
    }

    const forbiddenIdentifierFields = ['use', 'type', 'period', 'assigner'];

    forbiddenIdentifierFields.forEach((field) => {
      if (identifier[field] !== undefined) {
        errors.push(`subject.identifier.${field} não é permitido.`);
      }
    });
  }

  validateNote(condition, errors) {
    const note = condition.note;

    if (note === undefined || note === null) {
      return;
    }

    if (!Array.isArray(note)) {
      errors.push('note deve ser um array.');
      return;
    }

    if (note.length > 1) {
      errors.push('note permite no máximo um elemento.');
    }

    note.forEach((item, index) => {
      if (!item || typeof item !== 'object') {
        errors.push(`note[${index}] deve ser um objeto.`);
        return;
      }

      if (typeof item.text !== 'string' || item.text.trim() === '') {
        errors.push(`note[${index}].text é obrigatório.`);
      }

      if (item.authorReference !== undefined) {
        errors.push(`note[${index}].authorReference não é permitido.`);
      }

      if (item.authorString !== undefined) {
        errors.push(`note[${index}].authorString não é permitido.`);
      }

      if (item.time !== undefined) {
        errors.push(`note[${index}].time não é permitido.`);
      }
    });
  }
}

module.exports = new BRProblemaDiagnosticoValidator();
