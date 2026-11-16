const express = require('express');
const ConditionController = require('../controller/ConditionController');

const router = express.Router();

router.post('/', (req, res) => ConditionController.createCondition(req, res));

router.get('/search', (req, res) =>
  ConditionController.searchConditions(req, res)
);

router.get('/:id', (req, res) =>
  ConditionController.getConditionById(req, res)
);

router.put('/:id', (req, res) => ConditionController.updateCondition(req, res));

router.delete('/:id', (req, res) =>
  ConditionController.deleteCondition(req, res)
);

module.exports = router;
