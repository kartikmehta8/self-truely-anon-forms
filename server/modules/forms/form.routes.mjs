import { Router } from "express";
import {
  listFormsHandler,
  createFormHandler,
  getFormHandler,
  listResponsesHandler,
  createResponseHandler,
} from "./form.controller.mjs";

const router = Router();

router.get("/", listFormsHandler);
router.post("/", createFormHandler);
router.get("/:slug", getFormHandler);
router.get("/:slug/responses", listResponsesHandler);
router.post("/:slug/responses", createResponseHandler);

export default router;

