const { z } = require('zod');
const { ROLES } = require('../config/constants');
const { paginationQuerySchema } = require('./commonValidators');

const listUsersQuerySchema = z.object({
  ...paginationQuerySchema,
  search: z.string().trim().max(120).optional(),
  role: z.enum([ROLES.CUSTOMER, ROLES.ADMIN, 'all']).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

const listAuditLogsQuerySchema = z.object({
  ...paginationQuerySchema,
  action: z.string().trim().max(80).optional(),
  entityType: z.string().trim().max(80).optional(),
  actorEmail: z.string().trim().max(160).optional(),
});

module.exports = {
  listUsersQuerySchema,
  updateUserStatusSchema,
  listAuditLogsQuerySchema,
};
