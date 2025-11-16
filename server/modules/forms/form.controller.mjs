import {
  createFormFromRequest,
  getFormDetail,
  listAllForms,
  listFormResponses,
  createFormResponse,
} from "./form.service.mjs";

export function listFormsHandler(_req, res, next) {
  try {
    const forms = listAllForms();
    res.json({ forms });
  } catch (err) {
    next(err);
  }
}

export function createFormHandler(req, res, next) {
  try {
    const form = createFormFromRequest(req.body || {});
    res.status(201).json({ form });
  } catch (err) {
    next(err);
  }
}

export function getFormHandler(req, res, next) {
  try {
    const slug = req.params.slug;
    const form = getFormDetail(slug);
    res.json({ form });
  } catch (err) {
    next(err);
  }
}

export function listResponsesHandler(req, res, next) {
  try {
    const slug = req.params.slug;
    const data = listFormResponses(slug);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export function createResponseHandler(req, res, next) {
  try {
    const slug = req.params.slug;
    const response = createFormResponse(slug, req.body || {});
    res.status(201).json({ response });
  } catch (err) {
    next(err);
  }
}

