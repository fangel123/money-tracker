import { z } from "zod";
import { MAX_FRIENDS, MAX_PERSON_NAME } from "@/lib/split";

export const splitSchema = z
  .object({
    event: z.string().trim().min(1, "Tulis acaranya, misal makan malam 120rb").max(100, "Nama acara maksimal 100 karakter"),
    total: z.coerce.number().positive("Jumlah harus lebih dari 0").max(999999999999, "Jumlah terlalu besar"),
    account_id: z.string().uuid("Dompet tidak valid"),
    category_id: z.string().uuid("Kategori tidak valid"),
    date: z.string().refine((val) => !isNaN(Date.parse(val)), "Tanggal tidak valid"),
    /** Bagian teman; bagian sendiri = sisanya. */
    shares: z
      .array(
        z.object({
          name: z.string().trim().min(1, "Nama teman wajib diisi").max(MAX_PERSON_NAME, `Nama maksimal ${MAX_PERSON_NAME} karakter`),
          amount: z.coerce.number().positive("Bagian teman harus lebih dari 0"),
        })
      )
      .min(1, "Tambahkan minimal satu teman")
      .max(MAX_FRIENDS, `Maksimal ${MAX_FRIENDS} teman`),
  })
  .refine((data) => data.shares.reduce((sum, s) => sum + s.amount, 0) <= data.total, {
    path: ["shares"],
    message: "Bagian teman melebihi total",
  });

export type SplitFormData = z.infer<typeof splitSchema>;
