import { Router, type IRouter } from "express";
import healthRouter from "./health";
import jarvisRouter from "./jarvis";
import systemRouter from "./system";
import filesRouter from "./files";
import rcRouter from "./rc";
import stocksRouter from "./stocks";

const router: IRouter = Router();

router.use(healthRouter);
router.use(jarvisRouter);
router.use(systemRouter);
router.use(filesRouter);
router.use(rcRouter);
router.use(stocksRouter);

export default router;
