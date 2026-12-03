"use client";

import { generateReactHelpers } from "@uploadthing/react";
import type { UploadRouter } from "./core";

// Typed against our file router, so endpoint names and server data are checked.
export const { useUploadThing } = generateReactHelpers<UploadRouter>({ url: "/api/uploadthing" });
