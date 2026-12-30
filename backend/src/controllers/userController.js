const userService = require('../services/userService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile fetched.',
    data: { user },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body, req);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  await userService.changePassword(
    req.user._id,
    req.body.currentPassword,
    req.body.newPassword,
    req
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password changed successfully. Please log in again on other devices.',
  });
});

const getHistory = asyncHandler(async (req, res) => {
  const history = await userService.getUserHistory(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'History fetched.',
    data: history,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getHistory,
};
