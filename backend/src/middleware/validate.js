/**
 * Middleware validasi berbasis Zod.
 *
 * Menggantikan puluhan blok `if (!field) return res.status(400)` yang tersebar
 * di controller. Nilai hasil parse ditulis balik ke req sehingga controller
 * menerima data yang sudah bertipe benar (mis. string "50000" -> number 50000
 * dari body multipart).
 *
 *   router.post('/', validate({ body: createDonationSchema }), handler)
 */
export const validate = (schemas) => (req, res, next) => {
  for (const source of ['params', 'query', 'body']) {
    const schema = schemas[source];
    if (!schema) continue;

    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || source;
        if (!fields[key]) fields[key] = issue.message;
      }
      return res.status(400).json({
        status: 'error',
        message: result.error.issues[0]?.message ?? 'Input tidak valid.',
        errors: fields,
      });
    }

    req[source] = result.data;
  }

  return next();
};

export default validate;
