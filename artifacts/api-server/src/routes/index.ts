import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import feedRouter from "./feed";
import journalRouter from "./journal";
import scoresRouter from "./scores";
import insightsRouter from "./insights";
import eventsRouter from "./events";
import rewardsRouter from "./rewards";
import communityRouter from "./community";
import academicRouter from "./academic";
import dimensionsRouter from "./dimensions";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(feedRouter);
router.use(journalRouter);
router.use(scoresRouter);
router.use(insightsRouter);
router.use(eventsRouter);
router.use(rewardsRouter);
router.use(communityRouter);
router.use(academicRouter);
router.use(dimensionsRouter);

export default router;
