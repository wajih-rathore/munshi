/** Which "denied" message to give: "blocked" = this site is blocked in Chrome; "phone" = Chrome got no prompt, so the phone itself blocks it. */
export function deniedKind(state: PermissionState | undefined): "deniedBlocked" | "deniedPhone" {
  return state === "denied" ? "deniedBlocked" : "deniedPhone";
}

/** Camera permission state, or undefined where the Permissions API cannot query "camera". */
export async function cameraPermissionState(): Promise<PermissionState | undefined> {
  try {
    return (await navigator.permissions.query({ name: "camera" as PermissionName })).state;
  } catch {
    return undefined;
  }
}
