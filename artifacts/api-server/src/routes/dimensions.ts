import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { dimensionConfigsTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";
import type { Response, Request } from "express";

const router: IRouter = Router();

router.get("/dimensions/config", requireAuth, async (_req: Request, res: Response) => {
  const rows = await db.select().from(dimensionConfigsTable).orderBy(dimensionConfigsTable.id);
  const result = rows.map(row => ({
    ...row,
    tips: JSON.parse(row.tips) as string[],
  }));
  res.json(result);
});

export default router;
