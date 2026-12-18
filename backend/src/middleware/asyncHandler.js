// Express 4 no captura promesas rechazadas de handlers async. Este wrapper las
// envia al middleware central de errores para devolver respuestas coherentes.
module.exports = function asyncHandler(handler) {
  return function wrapped(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};
