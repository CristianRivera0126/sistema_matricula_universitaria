const Teacher = require("./Teacher");

// Punto único para importar todos los modelos
module.exports = {
  User: require("./User"),
  Teacher: require("./Teacher"),
  Career: require("./Career"),
  Subject: require("./Subject"),
  Period: require("./Period"),
  Section: require("./Section"),
  Enrollment: require("./Enrollment"),
  EnrollmentEvent: require("./EnrollmentEvent"),
};
