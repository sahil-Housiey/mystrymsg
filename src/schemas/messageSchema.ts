import { z } from 'zod'

export const messageSchema = z.object({
    content: z
        .string()
        .min(10, { message: 'Content must be of atleast 10 character' })
        .max(250, { message: 'Content must be no longer than 250 character' })
})