import { z } from 'zod'

export const NeedsSchema = z.object({
  deaf: z.boolean().default(false),
  lowVision: z.boolean().default(false),
  blind: z.boolean().default(false),
  wheelchair: z.boolean().default(false),
  elderly: z.boolean().default(false),
})

export const CreateSosSchema = z.object({
  clientId: z.string().min(4).max(64),
  idempotencyKey: z.string().min(4).max(128),
  needs: NeedsSchema.optional(),
  shelterId: z.string().max(32).optional(),
  message: z.string().max(400).optional(),
})

export const CancelSosSchema = z.object({
  clientId: z.string().min(4).max(64),
})

export const CheckinShelterSchema = z.object({
  clientId: z.string().min(4).max(64),
  count: z.number().int().min(1).max(6).default(1),
})

export const AdminLoginSchema = z.object({
  token: z.string().min(1),
})

export const CreateAlertSchema = z.object({
  cycloneName: z.string().min(1).max(80).default('Cyclone Vela'),
  severity: z.string().min(1).max(80).default('Severe cyclonic storm'),
  windKmh: z.number().int().min(40).max(300).default(110),
  leaveBy: z.string().min(1).max(40).default('4:00 PM'),
  minutesToLandfall: z.number().int().min(5).max(360).default(40),
})

export const SosStatusSchema = z.enum(['received', 'dispatched', 'acknowledged', 'resolved', 'cancelled'])

export const UpdateSosSchema = z.object({
  status: SosStatusSchema,
})

export const UpdateShelterSchema = z.object({
  occupied: z.number().int().min(0).max(5000).optional(),
  open: z.boolean().optional(),
  note: z.string().max(160).nullable().optional(),
})
