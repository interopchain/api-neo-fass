const PatientSchema = require('../model/patient/Patient');
const PractitionerSchema = require('../model/practitioner/Practitioner');
const ObservationSchema = require('../model/observation/Observation');
const CompositionSchema = require('../model/composition/composition');
const EncounterSchema = require('../model/Encounter/Encounter');
const ConditionSchema = require('../model/Condition/Condition');
const ProcedureSchema = require('../model/procedure/procedure');
const LocationSchema = require('../model/location/Location');
const DiagnosticReportSchema = require('../model/DiagnosticReport/DiagnosticReport');

const RESOURCE_MAP = {
  Patient: PatientSchema,
  Practitioner: PractitionerSchema,
  Observation: ObservationSchema,
  Composition: CompositionSchema,
  Encounter: EncounterSchema,
  Condition: ConditionSchema,
  Procedure: ProcedureSchema,
  Location: LocationSchema,
  DiagnosticReport: DiagnosticReportSchema,
};

async function saveResource(resource) {
  const Model = RESOURCE_MAP[resource.resourceType];
  if (!Model) {
    throw new Error(`ResourceType ${resource.resourceType} not supported.`);
  }
  const document = new Model(resource);
  const result = await document.save();
  return result._id;
}

const BundleController = {
  async processBundle(req, res) {
    const { type, entry } = req.body;

    if (!['collection', 'batch', 'document'].includes(type)) {
      return res.status(400).json({
        message: 'Only collection, batch, and document bundles are supported.',
      });
    }

    if (!Array.isArray(entry)) {
      return res
        .status(400)
        .json({ message: 'Invalid or missing entry array in bundle.' });
    }

    const results = [];

    if (type === 'collection') {
      for (const item of entry) {
        try {
          const insertedId = await saveResource(item.resource);
          results.push({
            id: insertedId,
            resourceType: item.resource.resourceType,
            status: 'created',
          });
        } catch (error) {
          results.push({
            resourceType: item.resource?.resourceType,
            status: 'error',
            message: error.message,
          });
        }
      }
      return res
        .status(201)
        .json({ message: 'Collection bundle processed', results });
    }

    if (type === 'document') {
      // Check if the first resource is a Composition
      if (entry[0]?.resource?.resourceType !== 'Composition') {
        return res.status(400).json({
          message: 'A document bundle must start with a Composition resource.',
        });
      }

      let serverError = false;

      for (const [index, item] of entry.entries()) {
        const resource = item?.resource;
        const resourceType = resource?.resourceType;

        try {
          if (!resourceType) {
            results.push({
              index,
              status: 'error',
              message: 'Missing resource or resourceType.',
            });
            continue;
          }

          if (
            !Object.prototype.hasOwnProperty.call(RESOURCE_MAP, resourceType)
          ) {
            results.push({
              index,
              resourceType,
              status: 'error',
              message: 'ResourceType not supported.',
            });
            continue;
          }

          console.log(`[Bundle] Processing entry ${index}: ${resourceType}`);

          const insertedId = await saveResource(resource);

          results.push({
            index,
            id: insertedId,
            fullUrl: item.fullUrl,
            resourceType,
            status: 'created',
          });
        } catch (error) {
          const validationError = ['ValidationError', 'CastError'].includes(
            error.name
          );

          if (!validationError) {
            serverError = true;
          }

          console.error(
            `[Bundle] Error in entry ${index}: ${resourceType}`,
            error.name
          );

          results.push({
            index,
            resourceType,
            fullUrl: item?.fullUrl,
            status: 'error',
            message: validationError
              ? 'Resource validation failed.'
              : 'Resource persistence failed.',
            fields: Object.keys(error.errors || {}),
          });
        }
      }

      const created = results.filter(
        (item) => item.status === 'created'
      ).length;

      const errors = results.filter((item) => item.status === 'error').length;

      const statusCode = serverError ? 500 : errors > 0 ? 422 : 201;

      return res.status(statusCode).json({
        message:
          errors === 0
            ? 'Document bundle processed successfully.'
            : 'Document bundle processed with errors.',
        bundleType: type,
        total: entry.length,
        created,
        errors,
        results,
      });
    }

    if (type === 'batch') {
      for (const item of entry) {
        const { resource, request } = item;
        if (!request?.method || !request?.url) {
          results.push({
            resourceType: resource?.resourceType,
            status: 'error',
            message: 'Missing request.method or request.url',
          });
          continue;
        }

        try {
          const method = request.method.toUpperCase();
          let result;

          if (method === 'POST') {
            delete resource.id;
            result = await saveResource(resource);
          } else {
            throw new Error(`Unsupported method in batch: ${method}`);
          }

          results.push({
            id: result,
            resourceType: resource.resourceType,
            status: 'success',
          });
        } catch (error) {
          results.push({
            resourceType: resource?.resourceType,
            status: 'error',
            message: error.message,
          });
        }
      }

      return res
        .status(200)
        .json({ message: 'Batch bundle processed', results });
    }
  },
};

module.exports = BundleController;
