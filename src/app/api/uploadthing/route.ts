import { createRouteHandler } from "uploadthing/next";
import { features } from "@/lib/env";
import { uploadRouter } from "@/features/uploads/core";

// UploadThing reads UPLOADTHING_TOKEN from the environment. Without it, uploads are
// switched off and this endpoint answers 404 instead of failing on every request.
const notConfigured = () => Response.json({ error: "Uploads aren’t set up." }, { status: 404 });

const handlers = features.uploads ? createRouteHandler({ router: uploadRouter }) : { GET: notConfigured, POST: notConfigured };

export const { GET, POST } = handlers;
