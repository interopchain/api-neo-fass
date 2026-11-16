const ConditionSchema = require('../model/Condition/Condition');
const mongoose = require('mongoose');

const BRProblemaDiagnosticoValidator = require('./validator/profiles/BRProblemaDiagnosticoValidator');

const BR_PROBLEMA_DIAGNOSTICO_PROFILE =
  'http://www.saude.gov.br/fhir/r4/StructureDefinition/BRProblemaDiagnostico';

class HttpError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

class ConditionService {
  /**
   * Cria um Condition.
   * Aplica a validação RNDS somente quando o perfil
   * BRProblemaDiagnostico estiver declarado.
   */
  async createCondition(condition) {
    const data = {
      ...condition,
      resourceType: 'Condition',
    };

    if (data.meta?.profile?.includes(BR_PROBLEMA_DIAGNOSTICO_PROFILE)) {
      BRProblemaDiagnosticoValidator.validate(data);
    }

    return await ConditionSchema.create(data);
  }

  async getConditionById(id) {
    return await this.findById(id);
  }

  async findById(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new HttpError('Condition not found!', 404);
    }

    const condition = await ConditionSchema.findById(id).exec();

    if (!condition) {
      throw new HttpError('Condition not found!', 404);
    }

    return condition;
  }

  async getConditionByIdentifier(identifier) {
    const query = {
      'identifier.value': identifier.value,
    };

    if (identifier.system) {
      query['identifier.system'] = identifier.system;
    }

    return await ConditionSchema.findOne(query).exec();
  }

  /**
   * Atualiza um Condition.
   *
   * Considera que o objeto recebido contém
   * o recurso completo, e não apenas os campos alterados.
   */
  async update(id, condition) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new HttpError('Condition not found!', 404);
    }

    const data = {
      ...condition,
      resourceType: 'Condition',
    };

    delete data._id;
    delete data.id;

    if (data.meta?.profile?.includes(BR_PROBLEMA_DIAGNOSTICO_PROFILE)) {
      BRProblemaDiagnosticoValidator.validate(data);
    }

    const updated = await ConditionSchema.findByIdAndUpdate(
      id,
      { $set: data },
      {
        new: true,
        runValidators: true,
      }
    ).exec();

    if (!updated) {
      throw new HttpError('Condition not found!', 404);
    }

    return updated;
  }

  async delete(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new HttpError('Condition not found!', 404);
    }

    const deleted = await ConditionSchema.findByIdAndDelete(id).exec();

    if (!deleted) {
      throw new HttpError('Condition not found!', 404);
    }

    return deleted;
  }

  async search(params = {}) {
    const query = {};

    if (params.subject) {
      query['subject.reference'] = params.subject;
    }

    if (params.patient) {
      query['subject.reference'] = params.patient;
    }

    if (params.clinicalStatus) {
      query['clinicalStatus.coding.code'] = params.clinicalStatus;
    }

    if (params.category) {
      query['category.coding.code'] = params.category;
    }

    if (params.code) {
      query['code.coding.code'] = params.code;
    }

    const conditions = await ConditionSchema.find(query).exec();

    return {
      resourceType: 'Bundle',
      type: 'searchset',
      total: conditions.length,
      entry: conditions.map((condition) => ({
        resource: condition.toObject(),
      })),
    };
  }
}

module.exports = new ConditionService();
