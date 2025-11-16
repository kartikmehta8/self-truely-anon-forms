import {
  createForm,
  getFormBySlug,
  listForms,
  listResponsesByFormId,
  createResponse,
} from "./form.repository.mjs";

function validateFormPayload(payload) {
  const { title, slug, fields } = payload;

  if (!title || typeof title !== "string") {
    throw new Error("Title is required");
  }

  if (!slug || typeof slug !== "string") {
    throw new Error("Slug is required");
  }

  if (!Array.isArray(fields) || fields.length === 0) {
    throw new Error("At least one field is required");
  }
}

export function createFormFromRequest(payload) {
  validateFormPayload(payload);

  const config = {
    fields: payload.fields,
  };

  // Theme is now fixed to the global bubblegum theme; persist a constant
  // to keep schema compatibility but do not expose it in the UI.
  return createForm({
    title: payload.title,
    description: payload.description || "",
    slug: payload.slug,
    theme: "light",
    config,
  });

}

export function getFormDetail(slug) {
  const form = getFormBySlug(slug);
  if (!form) {
    const error = new Error("Form not found");
    error.statusCode = 404;
    throw error;
  }
  return form;
}

export function listAllForms() {
  return listForms();
}

export function listFormResponses(slug) {
  const form = getFormBySlug(slug);
  if (!form) {
    const error = new Error("Form not found");
    error.statusCode = 404;
    throw error;
  }
  return {
    form: {
      id: form.id,
      title: form.title,
      slug: form.slug,
    },
    responses: listResponsesByFormId(form.id),
  };
}

export function createFormResponse(slug, payload) {
  const form = getFormBySlug(slug);
  if (!form) {
    const error = new Error("Form not found");
    error.statusCode = 404;
    throw error;
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    !payload.answers ||
    typeof payload.answers !== "object"
  ) {
    throw new Error("answers object is required");
  }

  if (
    !payload.selfVerification ||
    typeof payload.selfVerification !== "object" ||
    !payload.selfVerification.userIdentifier
  ) {
    throw new Error(
      "selfVerification with a userIdentifier is required. Make sure the user completes Self verification before submitting.",
    );
  }

  return createResponse({
    formId: form.id,
    answers: payload.answers,
    selfVerification: payload.selfVerification,
  });
}
