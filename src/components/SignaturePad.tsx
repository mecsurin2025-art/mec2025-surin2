import React, { useRef, useState, useEffect } from 'react';
import { Eraser, PenTool, Check } from 'lucide-react';

interface SignaturePadProps {
  id?: string;
  label: string;
  subtitle?: string;
  value?: string;
  onChange: (dataUrl: string) => void;
  required?: boolean;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  id,
  label,
  subtitle,
  value,
  onChange,
  required = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(!value);
  const [penColor, setPenColor] = useState<'#1e3a8a' | '#0f172a'>('#1e3a8a');

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 2.5;

    // Load initial value if present
    if (value && value.startsWith('data:image')) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
        setIsEmpty(false);
      };
      img.src = value;
    } else if (!value) {
      ctx.clearRect(0, 0, rect.width, rect.height);
      setIsEmpty(true);
    }
  }, [value]);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setIsEmpty(false);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;

    let dataUrl = canvas.toDataURL('image/png');
    if (dataUrl.length > 100000) {
      const temp = document.createElement('canvas');
      temp.width = canvas.width;
      temp.height = canvas.height;
      const tCtx = temp.getContext('2d');
      if (tCtx) {
        tCtx.fillStyle = '#ffffff';
        tCtx.fillRect(0, 0, temp.width, temp.height);
        tCtx.drawImage(canvas, 0, 0);
        dataUrl = temp.toDataURL('image/jpeg', 0.72);
      }
    }
    onChange(dataUrl);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    setIsEmpty(true);
    onChange('');
  };

  return (
    <div id={id} className="flex flex-col space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
          <PenTool className="w-3.5 h-3.5 text-blue-600" />
          <span>{label}</span>
          {required && <span className="text-rose-500">*</span>}
        </label>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setPenColor('#1e3a8a')}
              className={`w-4 h-4 rounded-full bg-blue-900 border ${
                penColor === '#1e3a8a' ? 'ring-2 ring-blue-500 ring-offset-1' : ''
              }`}
              title="หมึกน้ำเงิน"
            />
            <button
              type="button"
              onClick={() => setPenColor('#0f172a')}
              className={`w-4 h-4 rounded-full bg-slate-900 border ${
                penColor === '#0f172a' ? 'ring-2 ring-blue-500 ring-offset-1' : ''
              }`}
              title="หมึกดำ"
            />
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 transition-colors py-0.5 px-1.5 rounded hover:bg-slate-100"
          >
            <Eraser className="w-3 h-3" />
            <span>ล้าง</span>
          </button>
        </div>
      </div>

      <div className="relative rounded-lg border-2 border-dashed border-slate-300 bg-white hover:border-slate-400 focus-within:border-blue-500 transition-all overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-32 touch-none cursor-crosshair bg-white"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />

        {isEmpty && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-slate-400 text-xs gap-1 select-none">
            <span className="font-normal text-slate-400">ใช้นิ้วหรือเมาส์ลงลายมือชื่อที่นี่</span>
            {subtitle && <span className="text-[11px] text-slate-400">({subtitle})</span>}
          </div>
        )}

        {!isEmpty && (
          <div className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-emerald-600 flex items-center gap-0.5 bg-emerald-50 px-1.5 py-0.5 rounded">
            <Check className="w-3 h-3" />
            <span>บันทึกแล้ว</span>
          </div>
        )}
      </div>
    </div>
  );
};
