import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Loader2, LocateFixed, MapPin, Search, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Coords = {
    latitude: number | null;
    longitude: number | null;
};

type SearchResult = {
    place_id: number;
    display_name: string;
    lat: string;
    lon: string;
};

type Props = {
    value: Coords;
    onChange: (coords: Coords) => void;
    referenceLocation?: Coords | null;
    referenceLabel?: string;
    heightClass?: string;
};

const DEFAULT_CENTER: [number, number] = [-6.9175, 107.6191];

function createPinIcon(color: string): L.DivIcon {
    return L.divIcon({
        className: 'custom-leaflet-pin',
        html: `<div style="width:26px;height:26px;border-radius:9999px 9999px 9999px 0;background:${color};transform:rotate(-45deg);border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.35);"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 26],
    });
}

function haversineKm(a: Coords, b: Coords): number | null {
    if (
        a.latitude === null ||
        a.longitude === null ||
        b.latitude === null ||
        b.longitude === null
    ) {
        return null;
    }
    const R = 6371;
    const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
    const dLng = ((b.longitude - a.longitude) * Math.PI) / 180;
    const x =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((a.latitude * Math.PI) / 180) *
            Math.cos((b.latitude * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function MapPicker({
    value,
    onChange,
    referenceLocation,
    referenceLabel = 'Lokasi Toko',
    heightClass = 'h-60',
}: Props) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const markerRef = useRef<L.Marker | null>(null);
    const refMarkerRef = useRef<L.Marker | null>(null);
    const lineRef = useRef<L.Polyline | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    const [locating, setLocating] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [results, setResults] = useState<SearchResult[]>([]);
    const searchAbortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        const initialCenter: [number, number] =
            value.latitude !== null && value.longitude !== null
                ? [value.latitude, value.longitude]
                : referenceLocation?.latitude != null && referenceLocation?.longitude != null
                  ? [referenceLocation.latitude, referenceLocation.longitude]
                  : DEFAULT_CENTER;

        const map = L.map(containerRef.current, {
            center: initialCenter,
            zoom: 14,
            scrollWheelZoom: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap',
            maxZoom: 19,
        }).addTo(map);

        map.on('click', (e: L.LeafletMouseEvent) => {
            onChangeRef.current({
                latitude: Number(e.latlng.lat.toFixed(7)),
                longitude: Number(e.latlng.lng.toFixed(7)),
            });
        });

        mapRef.current = map;

        const resizeTimer = window.setTimeout(() => map.invalidateSize(), 250);

        return () => {
            window.clearTimeout(resizeTimer);
            map.remove();
            mapRef.current = null;
            markerRef.current = null;
            refMarkerRef.current = null;
            lineRef.current = null;
        };
    }, []);

    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (value.latitude !== null && value.longitude !== null) {
            const pos: [number, number] = [value.latitude, value.longitude];
            if (!markerRef.current) {
                const marker = L.marker(pos, {
                    draggable: true,
                    icon: createPinIcon('var(--primary)'),
                }).addTo(map);
                marker.on('dragend', () => {
                    const p = marker.getLatLng();
                    onChangeRef.current({
                        latitude: Number(p.lat.toFixed(7)),
                        longitude: Number(p.lng.toFixed(7)),
                    });
                });
                markerRef.current = marker;
            } else {
                markerRef.current.setLatLng(pos);
            }
        } else if (markerRef.current) {
            markerRef.current.remove();
            markerRef.current = null;
        }

        const hasRef =
            referenceLocation?.latitude != null && referenceLocation?.longitude != null;
        if (hasRef && referenceLocation) {
            const refPos: [number, number] = [
                referenceLocation.latitude as number,
                referenceLocation.longitude as number,
            ];
            if (!refMarkerRef.current) {
                refMarkerRef.current = L.marker(refPos, {
                    icon: createPinIcon('#f59e0b'),
                })
                    .bindTooltip(referenceLabel, { direction: 'top', offset: [0, -24] })
                    .addTo(map);
            } else {
                refMarkerRef.current.setLatLng(refPos);
            }

            if (value.latitude !== null && value.longitude !== null) {
                const pts: [number, number][] = [refPos, [value.latitude, value.longitude]];
                if (!lineRef.current) {
                    lineRef.current = L.polyline(pts, {
                        color: 'var(--primary)',
                        weight: 2.5,
                        dashArray: '6 6',
                    }).addTo(map);
                } else {
                    lineRef.current.setLatLngs(pts);
                }
            } else if (lineRef.current) {
                lineRef.current.remove();
                lineRef.current = null;
            }
        }
    }, [referenceLabel, referenceLocation, value.latitude, value.longitude]);

    const applyPosition = (lat: number, lng: number, zoom = 16) => {
        const coords = {
            latitude: Number(lat.toFixed(7)),
            longitude: Number(lng.toFixed(7)),
        };
        onChange(coords);
        mapRef.current?.setView([coords.latitude, coords.longitude], zoom, { animate: true });
    };

    const runSearch = async (query: string, silentWhenEmpty = false) => {
        const q = query.trim();
        if (q.length < 3) {
            if (!silentWhenEmpty) {
                toast.error('Ketik minimal 3 huruf nama jalan, daerah, atau kota.');
            }
            return;
        }
        searchAbortRef.current?.abort();
        const controller = new AbortController();
        searchAbortRef.current = controller;

        setSearching(true);
        try {
            const url = `/tenant/geo/search?q=${encodeURIComponent(q)}`;
            const res = await fetch(url, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) {
                if (!silentWhenEmpty) toast.error('Gagal mencari lokasi. Coba lagi.');
                return;
            }
            const data = (await res.json()) as SearchResult[];
            setResults(data);
            if (!silentWhenEmpty && data.length === 0) {
                toast.warning('Lokasi tidak ditemukan. Coba kata kunci yang lebih umum.');
            }
        } catch (err) {
            if ((err as Error)?.name !== 'AbortError' && !silentWhenEmpty) {
                toast.error('Koneksi gagal saat mencari lokasi.');
            }
        } finally {
            setSearching(false);
        }
    };

    const handleSearch = async () => {
        await runSearch(searchQuery, false);
    };

    useEffect(() => {
        const q = searchQuery.trim();
        if (q.length < 3) {
            setResults([]);
            return;
        }
        const timer = window.setTimeout(() => {
            void runSearch(q, true);
        }, 450);
        return () => window.clearTimeout(timer);
    }, [searchQuery]);

    const fallbackToIpLocation = async () => {
        try {
            const res = await fetch('/tenant/geo/locate', {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) {
                throw new Error('ip lookup failed');
            }
            const data = (await res.json()) as {
                latitude?: number;
                longitude?: number;
                city?: string | null;
            };
            if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
                applyPosition(data.latitude, data.longitude, 13);
                toast.success(
                    `Perkiraan lokasi via jaringan${data.city ? ` (${data.city})` : ''}. Geser pin atau cari jalan untuk lebih tepat.`,
                );
                return;
            }
            toast.error('Lokasi tidak tersedia. Gunakan pencarian alamat di atas.');
        } catch {
            toast.error('Waktu pencarian lokasi habis. Gunakan pencarian alamat di atas.');
        } finally {
            setLocating(false);
        }
    };

    const useCurrentLocation = () => {
        if (!navigator.geolocation) {
            setLocating(true);
            void fallbackToIpLocation();
            return;
        }
        setLocating(true);

        const onSuccess = (pos: GeolocationPosition) => {
            applyPosition(pos.coords.latitude, pos.coords.longitude, 16);
            setLocating(false);
            toast.success('Lokasi Anda berhasil ditemukan.');
        };

        const handleError = (err: GeolocationPositionError) => {
            if (err.code === err.PERMISSION_DENIED) {
                setLocating(false);
                toast.error('Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser.');
                return;
            }
            void fallbackToIpLocation();
        };

        navigator.geolocation.getCurrentPosition(
            onSuccess,
            (err) => {
                if (err.code !== err.PERMISSION_DENIED) {
                    navigator.geolocation.getCurrentPosition(onSuccess, handleError, {
                        enableHighAccuracy: false,
                        timeout: 5000,
                        maximumAge: 60000,
                    });
                    return;
                }
                handleError(err);
            },
            { enableHighAccuracy: true, timeout: 4000, maximumAge: 30000 },
        );
    };

    const distance = referenceLocation ? haversineKm(referenceLocation, value) : null;

    return (
        <div className="space-y-2">
            {/* Search Location Bar */}
            <div className="relative space-y-1.5">
                <div className="flex gap-1.5">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground" />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    void handleSearch();
                                }
                            }}
                            placeholder="Cari alamat, jalan, atau kota..."
                            className="h-8.5 rounded-lg bg-background pl-8 text-xs"
                        />
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        disabled={searching}
                        className="h-8.5 shrink-0 rounded-lg bg-primary px-3 text-xs text-primary-foreground hover:bg-primary/90"
                        onClick={() => void handleSearch()}
                    >
                        {searching ? <Loader2 className="size-3.5 animate-spin" /> : 'Cari'}
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={locating}
                        title="Gunakan lokasi saya"
                        className="h-8.5 shrink-0 gap-1 rounded-lg px-2.5 text-xs"
                        onClick={useCurrentLocation}
                    >
                        {locating ? (
                            <Loader2 className="size-3.5 animate-spin text-primary" />
                        ) : (
                            <LocateFixed className="size-3.5 text-primary" />
                        )}
                        <span className="hidden sm:inline">Lokasi Saya</span>
                    </Button>
                </div>

                {results.length > 0 && (
                    <div className="max-h-40 divide-y overflow-y-auto rounded-lg border bg-popover shadow-md">
                        {results.map((item) => (
                            <button
                                key={item.place_id}
                                type="button"
                                className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-muted/70"
                                onClick={() => {
                                    applyPosition(Number(item.lat), Number(item.lon), 16);
                                    setResults([]);
                                    setSearchQuery(item.display_name.split(',').slice(0, 2).join(','));
                                }}
                            >
                                <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                                <span className="line-clamp-2">{item.display_name}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div
                ref={containerRef}
                className={`relative z-0 w-full overflow-hidden rounded-xl border bg-muted ${heightClass}`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-mono">
                    <MapPin className="size-3 text-primary" />
                    {value.latitude !== null && value.longitude !== null
                        ? `${value.latitude.toFixed(6)}, ${value.longitude.toFixed(6)}`
                        : 'Klik peta atau cari alamat di atas'}
                </span>
                <div className="flex items-center gap-2">
                    {distance !== null && (
                        <span className="font-semibold text-primary">
                            Jarak: {distance.toFixed(2)} km dari toko
                        </span>
                    )}
                    {value.latitude !== null && value.longitude !== null && (
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 rounded px-1.5 text-[11px] text-destructive hover:text-destructive"
                            onClick={() => onChange({ latitude: null, longitude: null })}
                        >
                            <Trash2 className="mr-1 size-3" />
                            Hapus Pin
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
