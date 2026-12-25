<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProductImageSeeder extends Seeder
{
    public function run(): void
    {
        $products = Product::withoutGlobalScopes()
            ->with('category')
            ->get();

        foreach ($products as $product) {
            if ($product->image_path !== null && $product->image_path !== '' && Storage::disk('public')->exists($product->image_path)) {
                continue;
            }

            $slug = Str::slug($product->sku ?: $product->name);
            $path = "products/{$slug}.svg";

            if (! Storage::disk('public')->exists($path)) {
                $svg = $this->renderSvg($product);
                Storage::disk('public')->put($path, $svg);
            }

            $product->update(['image_path' => $path]);
        }
    }

    private function renderSvg(Product $product): string
    {
        $category = Str::lower($product->category?->name ?? '');
        $name = Str::lower($product->name);

        [$bgStart, $bgEnd, $accent, $glyph] = match (true) {
            $product->isService() => ['#0f766e', '#115e59', '#99f6e4', $this->serviceGlyph()],
            Str::contains($name, ['air', 'mineral']) => ['#0369a1', '#0c4a6e', '#bae6fd', $this->bottleGlyph()],
            Str::contains($name, ['teh', 'botol']) => ['#b45309', '#78350f', '#fde68a', $this->bottleGlyph()],
            Str::contains($name, ['kopi']) => ['#57534e', '#292524', '#d6d3d1', $this->canGlyph()],
            Str::contains($name, ['beras', 'gula']) => ['#15803d', '#14532d', '#bbf7d0', $this->sackGlyph()],
            Str::contains($name, ['minyak']) => ['#ca8a04', '#713f12', '#fef08a', $this->bottleGlyph()],
            Str::contains($name, ['telur']) => ['#c2410c', '#7c2d12', '#fed7aa', $this->eggsGlyph()],
            Str::contains($name, ['keripik', 'snack']) => ['#be123c', '#881337', '#fecdd3', $this->snackGlyph()],
            Str::contains($name, ['rokok', 'penamas']) => ['#475569', '#1e293b', '#cbd5e1', $this->boxGlyph()],
            Str::contains($category, ['minuman']) => ['#0284c7', '#075985', '#bae6fd', $this->bottleGlyph()],
            Str::contains($category, ['sembako']) => ['#0d9488', '#115e59', '#99f6e4', $this->sackGlyph()],
            default => ['#334155', '#0f172a', '#94a3b8', $this->boxGlyph()],
        };

        $safeName = htmlspecialchars(Str::limit($product->name, 26), ENT_QUOTES, 'UTF-8');
        $safeBadge = htmlspecialchars(Str::upper($product->sku ?: ($product->isService() ? 'JASA' : 'ITEM')), ENT_QUOTES, 'UTF-8');
        $gradId = 'g_'.substr(md5($product->id.'-'.$product->name), 0, 8);

        return <<<SVG
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">
  <defs>
    <linearGradient id="{$gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="{$bgStart}"/>
      <stop offset="100%" stop-color="{$bgEnd}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#{$gradId})"/>
  <circle cx="520" cy="70" r="140" fill="{$accent}" fill-opacity="0.10"/>
  <circle cx="110" cy="340" r="120" fill="{$accent}" fill-opacity="0.08"/>
  <g transform="translate(230, 72)" fill="none" stroke="{$accent}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.95">
    {$glyph}
  </g>
  <rect x="28" y="24" width="128" height="34" rx="17" fill="#000000" fill-opacity="0.28"/>
  <text x="92" y="46" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" font-weight="700" letter-spacing="1" fill="#ffffff">{$safeBadge}</text>
  <text x="320" y="346" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="24" font-weight="700" fill="#ffffff" fill-opacity="0.95">{$safeName}</text>
</svg>
SVG;
    }

    private function bottleGlyph(): string
    {
        return '<rect x="68" y="10" width="44" height="24" rx="6" fill="currentColor" fill-opacity="0.08"/><path d="M74 34 L56 76 V186 A16 16 0 0 0 72 202 H108 A16 16 0 0 0 124 186 V76 L106 34"/><line x1="56" y1="112" x2="124" y2="112"/><line x1="56" y1="152" x2="124" y2="152"/>';
    }

    private function canGlyph(): string
    {
        return '<rect x="48" y="36" width="84" height="160" rx="14"/><line x1="48" y1="70" x2="132" y2="70"/><line x1="48" y1="158" x2="132" y2="158"/><ellipse cx="90" cy="36" rx="34" ry="8"/>';
    }

    private function sackGlyph(): string
    {
        return '<path d="M62 44 L50 18 C68 28 112 28 130 18 L118 44"/><path d="M56 54 C30 96 28 164 46 192 C60 206 120 206 134 192 C152 164 150 96 124 54 Z"/><line x1="58" y1="54" x2="122" y2="54"/>';
    }

    private function eggsGlyph(): string
    {
        return '<ellipse cx="64" cy="116" rx="30" ry="40"/><ellipse cx="116" cy="126" rx="32" ry="44"/><path d="M26 154 H154 L144 192 H36 Z"/>';
    }

    private function snackGlyph(): string
    {
        return '<path d="M48 34 L62 20 L78 34 L94 20 L110 34 L126 20 L134 34 V186 L120 200 L104 186 L88 200 L72 186 L56 200 L48 186 Z"/><circle cx="91" cy="110" r="24"/>';
    }

    private function serviceGlyph(): string
    {
        return '<path d="M126 54 A34 34 0 0 1 82 98 L40 140 A14 14 0 0 0 60 160 L102 118 A34 34 0 0 1 146 74 L126 94 L106 74 Z"/>';
    }

    private function boxGlyph(): string
    {
        return '<path d="M90 22 L156 56 V142 L90 176 L24 142 V56 Z"/><line x1="24" y1="56" x2="90" y2="90"/><line x1="156" y1="56" x2="90" y2="90"/><line x1="90" y1="90" x2="90" y2="176"/>';
    }
}
