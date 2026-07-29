/**
 * Express 4 tidak menangkap rejected promise dari handler async.
 * Wrapper ini meneruskannya ke error handler terpusat, sehingga controller
 * tidak perlu try/catch berulang di setiap fungsi.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
