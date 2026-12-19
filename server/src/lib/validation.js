import { z } from 'zod';

const requiredText = (min, max) => z.string().trim().min(min).max(max);

export const createIncidentSchema = z.object({
  title: requiredText(4, 120),
  service: requiredText(2, 60),
  severity: z.enum(['Critical', 'High', 'Medium', 'Low']),
  owner: requiredText(2, 60),
  description: requiredText(8, 1000),
}).strict();

export const updateIncidentSchema = z.object({
  title: requiredText(4, 120).optional(),
  service: requiredText(2, 60).optional(),
  severity: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  status: z.enum(['Investigating', 'Identified', 'Monitoring', 'Resolved']).optional(),
  owner: requiredText(2, 60).optional(),
  description: requiredText(8, 1000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update.');

export function validate(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const error = new Error('Please check the submitted fields.');
    error.status = 400;
    error.details = result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message }));
    throw error;
  }
  return result.data;
}
