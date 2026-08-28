import { toast as radixToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";

/**
 * Compatibility shim: exposes a sonner-style `toast` API backed by the Radix
 * toast store, so the app renders every notification through the single
 * <Toaster /> mounted in App. New code should prefer `useToast()`.
 */
type SonnerData = {
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
};

type ToastInput = string | ({ title?: string; description?: string } & SonnerData);

const activeDismissals = new Set<() => void>();

function toRadixInput(
  message: ToastInput,
  data?: SonnerData,
  variant?: "default" | "destructive"
) {
  const base =
    typeof message === "string"
      ? {
          title: message,
          description: data?.description,
        }
      : {
          title: message.title ?? message.description ?? "",
          description: message.description,
        };
  const action = data?.action ?? (typeof message === "string" ? undefined : message.action);
  return {
    ...base,
    variant,
    duration: data?.duration ?? (typeof message === "string" ? undefined : message.duration),
    action: action ? (
      <ToastAction altText={action.label} onClick={action.onClick}>
        {action.label}
      </ToastAction>
    ) : undefined,
  };
}

function show(message: ToastInput, data?: SonnerData) {
  const result = radixToast(toRadixInput(message, data));
  activeDismissals.add(result.dismiss);
  return result.id;
}

show.success = (message: ToastInput, data?: SonnerData) => {
  return show(message, data);
};
show.error = (message: ToastInput, data?: SonnerData) => {
  const result = radixToast(toRadixInput(message, data, "destructive"));
  activeDismissals.add(result.dismiss);
  return result.id;
};
show.warning = show;
show.info = show;
show.dismiss = (id?: string | number) => {
  if (id === undefined) {
    for (const dismiss of activeDismissals) dismiss();
    activeDismissals.clear();
    return;
  }
  for (const dismiss of activeDismissals) dismiss();
};

export { show as toast };

export function Toaster() {
  return null;
}
