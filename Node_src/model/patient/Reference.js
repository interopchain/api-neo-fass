const mongoose = require('mongoose');
const Identifier = require('./Identifier');

module.exports = new mongoose.Schema(
  {
    reference: {
      type: String,
      default: undefined,
    },
    type: {
      type: String,
      default: undefined,
    },
    identifier: {
      type: Identifier,
      default: undefined,
    },
    display: {
      type: String,
      default: undefined,
    },
    extension: {
      type: [mongoose.Schema.Types.Mixed],
      default: undefined,
    },
  },
  {
    _id: false,
  }
);
