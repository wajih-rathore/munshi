// Demo avatars (public/demo/faces, who is who in its README). The files have neutral names so no person's
// name reaches an image address, the page source or a network log (Private mode, docs/DESIGN.md §7.10).
export const DEMO_FACES = {
  nasreen: "/demo/faces/f1.svg",
  hamza: "/demo/faces/f2.svg",
  aliKhan: "/demo/faces/f3.svg",
  aliRaza: "/demo/faces/f4.svg",
  bilalTraders: "/demo/faces/f5.svg",
  bilalAhmed: "/demo/faces/f6.svg",
  groceryStore: "/demo/faces/f7.svg",
  lesco: "/demo/faces/f8.svg",
} as const;

/** The faces a family member can pick for the guardian (people only, not Nasreen, the store or the biller). */
export const GUARDIAN_FACE_IDS = ["f2", "f3", "f4", "f5", "f6"] as const;
export type GuardianFaceId = (typeof GUARDIAN_FACE_IDS)[number];
export const faceUrl = (id: GuardianFaceId) => `/demo/faces/${id}.svg`;
