/**
 * Helper untuk mengirimkan respons sukses
 * @param {Object} res - Object response dari Express
 * @param {String} message - Pesan sukses
 * @param {Object|Array|null} data - Data yang ingin dikirimkan ke frontend (opsional)
 * @param {Number} statusCode - HTTP Status Code (default: 200)
 */
export const sendSuccess = (res, message, data = null, statusCode = 200) => {
  const responsePayload = {
    success: true,
    message,
  };

  // Jika ada data yang dikirim, masukkan ke dalam payload
  if (data !== null) {
    responsePayload.data = data;
  }

  return res.status(statusCode).json(responsePayload);
};

/**
 * Helper untuk mengirimkan respons error
 * @param {Object} res - Object response dari Express
 * @param {String} message - Pesan error / kegagalan
 * @param {Number} statusCode - HTTP Status Code (default: 500)
 */
export const sendError = (res, message, statusCode = 500) => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};