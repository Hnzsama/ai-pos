import { RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

type Props = {
    open: boolean;
    imageSrc: string | null;
    aspectRatio?: number;
    outputWidth?: number;
    outputHeight?: number;
    fileName?: string;
    onClose: () => void;
    onCropped: (file: File) => void;
};

export function ImageCropperDialog({
    open,
    imageSrc,
    aspectRatio = 16 / 10,
    outputWidth = 640,
    outputHeight = 400,
    fileName = 'product-image.jpg',
    onClose,
    onCropped,
}: Props) {
    const imgRef = useRef<HTMLImageElement | null>(null);
    const frameRef = useRef<HTMLDivElement | null>(null);
    const dragStartRef = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(
        null,
    );

    const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (open) {
            setZoom(1);
            setRotation(0);
            setOffset({ x: 0, y: 0 });
            setNaturalSize(null);
        }
    }, [open, imageSrc]);

    const getEffectiveDimensions = useCallback(() => {
        if (!naturalSize) return { w: 1, h: 1 };
        const rotated = rotation % 180 !== 0;
        return rotated
            ? { w: naturalSize.h, h: naturalSize.w }
            : { w: naturalSize.w, h: naturalSize.h };
    }, [naturalSize, rotation]);

    const getBaseScale = useCallback(
        (frameW: number, frameH: number) => {
            const eff = getEffectiveDimensions();
            return Math.max(frameW / eff.w, frameH / eff.h);
        },
        [getEffectiveDimensions],
    );

    const clampOffset = useCallback(
        (x: number, y: number, targetZoom: number) => {
            const frame = frameRef.current;
            if (!frame || !naturalSize) return { x, y };
            const rect = frame.getBoundingClientRect();
            const eff = getEffectiveDimensions();
            const scale = getBaseScale(rect.width, rect.height) * targetZoom;
            const maxX = Math.max(0, (eff.w * scale - rect.width) / 2);
            const maxY = Math.max(0, (eff.h * scale - rect.height) / 2);
            return {
                x: Math.max(-maxX, Math.min(maxX, x)),
                y: Math.max(-maxY, Math.min(maxY, y)),
            };
        },
        [getBaseScale, getEffectiveDimensions, naturalSize],
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            offsetX: offset.x,
            offsetY: offset.y,
        };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!dragStartRef.current) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        setOffset(
            clampOffset(
                dragStartRef.current.offsetX + dx,
                dragStartRef.current.offsetY + dy,
                zoom,
            ),
        );
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
        dragStartRef.current = null;
    };

    const handleZoomChange = (nextZoom: number) => {
        const clampedZoom = Math.max(1, Math.min(3, nextZoom));
        setZoom(clampedZoom);
        setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
    };

    const handleRotate = () => {
        setRotation((prev) => (prev + 90) % 360);
        setOffset({ x: 0, y: 0 });
    };

    const handleConfirm = () => {
        const img = imgRef.current;
        const frame = frameRef.current;
        if (!img || !frame || !naturalSize) return;

        setProcessing(true);
        const rect = frame.getBoundingClientRect();
        const canvas = document.createElement('canvas');
        canvas.width = outputWidth;
        canvas.height = outputHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            setProcessing(false);
            return;
        }

        const ratioX = outputWidth / rect.width;
        const ratioY = outputHeight / rect.height;
        const baseScale = getBaseScale(rect.width, rect.height);
        const totalScale = baseScale * zoom * ratioX;

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, outputWidth, outputHeight);

        ctx.save();
        ctx.translate(
            outputWidth / 2 + offset.x * ratioX,
            outputHeight / 2 + offset.y * ratioY,
        );
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.scale(totalScale, totalScale);
        ctx.drawImage(img, -naturalSize.w / 2, -naturalSize.h / 2);
        ctx.restore();

        canvas.toBlob(
            (blob) => {
                setProcessing(false);
                if (!blob) return;
                const croppedFile = new File([blob], fileName, { type: 'image/jpeg' });
                onCropped(croppedFile);
            },
            'image/jpeg',
            0.9,
        );
    };

    const frameWidth = frameRef.current?.getBoundingClientRect().width ?? 360;
    const frameHeight = frameRef.current?.getBoundingClientRect().height ?? frameWidth / aspectRatio;
    const previewScale = naturalSize
        ? getBaseScale(frameWidth, frameHeight) * zoom
        : 1;

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="max-w-md p-4">
                <DialogHeader>
                    <DialogTitle className="text-base">Potong Foto Produk</DialogTitle>
                    <DialogDescription className="text-xs">
                        Geser dan perbesar agar pas di bingkai ({outputWidth}×{outputHeight} px).
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                    <div
                        ref={frameRef}
                        className="relative w-full cursor-grab overflow-hidden rounded-xl border bg-black active:cursor-grabbing touch-none"
                        style={{ aspectRatio }}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                    >
                        {imageSrc && (
                            <img
                                ref={imgRef}
                                src={imageSrc}
                                alt="Crop preview"
                                draggable={false}
                                onLoad={(e) => {
                                    const target = e.currentTarget;
                                    setNaturalSize({
                                        w: target.naturalWidth,
                                        h: target.naturalHeight,
                                    });
                                    setOffset({ x: 0, y: 0 });
                                }}
                                style={{
                                    position: 'absolute',
                                    left: '50%',
                                    top: '50%',
                                    width: naturalSize ? `${naturalSize.w}px` : 'auto',
                                    height: naturalSize ? `${naturalSize.h}px` : 'auto',
                                    maxWidth: 'none',
                                    maxHeight: 'none',
                                    transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${previewScale})`,
                                    transformOrigin: 'center center',
                                }}
                            />
                        )}

                        {/* Subtle rule-of-thirds overlay */}
                        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                            {Array.from({ length: 9 }).map((_, i) => (
                                <div key={i} className="border border-white/15" />
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="size-8 shrink-0 rounded-lg"
                            aria-label="Perkecil"
                            onClick={() => handleZoomChange(zoom - 0.15)}
                        >
                            <ZoomOut className="size-3.5" />
                        </Button>
                        <input
                            type="range"
                            min={1}
                            max={3}
                            step={0.05}
                            value={zoom}
                            onChange={(e) => handleZoomChange(Number(e.target.value))}
                            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-muted accent-primary"
                            aria-label="Perbesar gambar"
                        />
                        <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="size-8 shrink-0 rounded-lg"
                            aria-label="Perbesar"
                            onClick={() => handleZoomChange(zoom + 0.15)}
                        >
                            <ZoomIn className="size-3.5" />
                        </Button>
                        <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="size-8 shrink-0 rounded-lg"
                            aria-label="Putar 90 derajat"
                            onClick={handleRotate}
                        >
                            <RotateCw className="size-3.5" />
                        </Button>
                    </div>
                </div>

                <DialogFooter className="flex-row gap-2 sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        className="flex-1 rounded-lg sm:flex-none"
                        onClick={onClose}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        disabled={!naturalSize || processing}
                        className="flex-1 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:flex-none"
                        onClick={handleConfirm}
                    >
                        {processing ? 'Memproses...' : 'Gunakan Foto'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
