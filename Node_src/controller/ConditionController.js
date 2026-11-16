const ConditionService = require('../service/ConditionService');

class ConditionController {
  async createCondition(req, res) {
    try {
      const result = await ConditionService.createCondition(req.body);

      return res.status(201).json(result);
    } catch (e) {
      return res.status(e.statusCode || 400).json({
        error: e.message,
      });
    }
  }

  async getConditionById(req, res) {
    try {
      const result = await ConditionService.getConditionById(req.params.id);

      return res.status(200).json(result);
    } catch (e) {
      return res.status(e.statusCode || 500).json({
        error: e.message,
      });
    }
  }

  async deleteCondition(req, res) {
    try {
      await ConditionService.delete(req.params.id);

      return res.status(204).send();
    } catch (e) {
      return res.status(e.statusCode || 500).json({
        error: e.message,
      });
    }
  }

  async updateCondition(req, res) {
    try {
      const result = await ConditionService.update(req.params.id, req.body);

      return res.status(200).json(result);
    } catch (e) {
      return res.status(e.statusCode || 500).json({
        error: e.message,
      });
    }
  }

  async searchConditions(req, res) {
    try {
      const result = await ConditionService.search(req.query);

      return res.status(200).json(result);
    } catch (e) {
      return res.status(500).json({
        error: e.message,
      });
    }
  }
}

module.exports = new ConditionController();
