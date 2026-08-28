import { useRef, useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { RotateCcw, Pen, Type } from "lucide-react";

interface Props {
  onSave: (dataUrl: string) => void;
  onClear?: () => void;
  width?: number;
  height?: number;
}

const SIGNATURE_FONTS =
  "'Segoe Script', 'Brush Script MT', 'Snell Roundhand', 'Apple Chancery', cursive";

export const SignaturePad = ({ onSave, onClear, width = 500, height = 200 }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [typedName, setTypedName] = useState("");
  const lastPoint = useRef<{ x: number; y: number } | null>(null);

  const drawGuideLine = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#d4d4d8";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(20, height - 30);
    ctx.lineTo(width - 20, height - 30);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#000";
  }, [width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    drawGuideLine();
  }, [width, height, drawGuideLine]);

  const getPos = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    // Scale CSS-pixel positions into the canvas's internal coordinate space so
    // strokes stay accurate when the canvas is displayed smaller than its
    // intrinsic size (e.g. on phones).
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    const point = "touches" in e ? e.touches[0] : e;
    return {
      x: (point.clientX - rect.left) * scaleX,
      y: (point.clientY - rect.top) * scaleY,
    };
  }, []);

  const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsDrawing(true);
    lastPoint.current = getPos(e);
  }, [getPos]);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(lastPoint.current?.x ?? pos.x, lastPoint.current?.y ?? pos.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    lastPoint.current = pos;
    setHasSignature(true);
  }, [isDrawing, getPos]);

  const stopDrawing = useCallback(() => {
    setIsDrawing(false);
    lastPoint.current = null;
  }, []);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    drawGuideLine();
  }, [width, height, drawGuideLine]);

  const clear = () => {
    setHasSignature(false);
    onClear?.();
    if (mode === "draw") {
      clearCanvas();
    } else {
      setTypedName("");
    }
  };

  const save = () => {
    if (mode === "draw") {
      const canvas = canvasRef.current;
      if (!canvas) return;
      onSave(canvas.toDataURL("image/png"));
      return;
    }

    // Type-to-sign: render the typed name into a PNG so downstream
    // storage stays identical to drawn signatures.
    const offscreen = document.createElement("canvas");
    offscreen.width = width;
    offscreen.height = height;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return;

    let fontSize = 52;
    ctx.font = `${fontSize}px ${SIGNATURE_FONTS}`;
    while (ctx.measureText(typedName).width > width - 60 && fontSize > 18) {
      fontSize -= 2;
      ctx.font = `${fontSize}px ${SIGNATURE_FONTS}`;
    }
    ctx.fillStyle = "#111827";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(typedName, 30, height - 45);
    onSave(offscreen.toDataURL("image/png"));
  };

  const canSave = mode === "draw" ? hasSignature : typedName.trim().length >= 2;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1 w-fit">
        <button
          type="button"
          onClick={() => {
            if (mode === "draw") return;
            setMode("draw");
            setHasSignature(false);
            onClear?.();
          }}
          aria-pressed={mode === "draw"}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            mode === "draw"
              ? "bg-background shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Pen className="h-3.5 w-3.5" />
          Draw
        </button>
        <button
          type="button"
          onClick={() => {
            if (mode === "type") return;
            setMode("type");
            clearCanvas();
            setHasSignature(false);
            onClear?.();
          }}
          aria-pressed={mode === "type"}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            mode === "type"
              ? "bg-background shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Type className="h-3.5 w-3.5" />
          Type
        </button>
      </div>

      {mode === "draw" ? (
        <>
          <div className="border border-border rounded-lg overflow-hidden bg-white">
            <canvas
              ref={canvasRef}
              width={width}
              height={height}
              className="touch-none cursor-crosshair w-full"
              style={{ maxWidth: "100%", height: "auto" }}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
            />
          </div>
          <p className="text-xs text-muted-foreground">Sign above using your mouse or finger</p>
        </>
      ) : (
        <>
          <div className="border border-border rounded-lg overflow-hidden bg-white px-6 flex items-end">
            <span
              aria-hidden
              className="block w-full select-none truncate text-[#111827]"
              style={{
                fontFamily: SIGNATURE_FONTS,
                fontSize: Math.max(
                  20,
                  Math.min(48, (500 / Math.max(typedName.length, 6)) * 1.9),
                ),
                lineHeight: "170px",
              }}
            >
              {typedName || "Your signature"}
            </span>
          </div>
          <input
            type="text"
            value={typedName}
            onChange={(e) => {
              setTypedName(e.target.value);
              setHasSignature(e.target.value.trim().length >= 2);
            }}
            placeholder="Type your full legal name"
            maxLength={100}
            autoComplete="off"
            className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p className="text-xs text-muted-foreground">
            Typing your full legal name is a valid electronic signature under the ESIGN Act and UETA
          </p>
        </>
      )}

      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={clear}>
          <RotateCcw className="h-3.5 w-3.5 mr-1" />
          Clear
        </Button>
        {canSave && (
          <Button size="sm" onClick={save}>
            Use Signature
          </Button>
        )}
      </div>
    </div>
  );
};
