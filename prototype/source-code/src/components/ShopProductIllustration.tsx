import React, { useId } from 'react';
import type { ShopItemId } from '../../shared/shopCatalog.ts';

interface ShopProductIllustrationProps {
  itemId: ShopItemId;
  artworkId: string;
  label: string;
  className?: string;
}

/**
 * Draws each souvenir shop product as a clean, simple shape with its matching
 * museum artwork (/artworks/{id}.svg) printed on it.
 */
export function ShopProductIllustration({
  itemId,
  artworkId,
  label,
  className = 'w-full aspect-[4/3]',
}: ShopProductIllustrationProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clipId = `shop-art-${itemId}-${uid}`;
  const artHref = `/artworks/${artworkId}.svg`;

  return (
    <div
      className={`relative rounded-xl bg-[#f5f8f8] border border-neutral-200/80 overflow-hidden flex items-center justify-center ${className}`}
    >
      <svg
        viewBox="0 0 320 240"
        role="img"
        aria-label={label}
        className="w-full h-full block"
      >
        <rect width="320" height="240" fill="#f5f8f8" />

        {itemId === 'postcards' && (
          <g>
            {/* Three fanned postcards */}
            <g transform="translate(158 122) rotate(-11)">
              <rect
                x="-82"
                y="-54"
                width="164"
                height="108"
                rx="6"
                fill="#ffffff"
                stroke="#cbd5d7"
                strokeWidth="2"
              />
              <rect x="-74" y="-46" width="148" height="92" rx="3" fill="#e6f2f3" />
            </g>
            <g transform="translate(166 120) rotate(6)">
              <rect
                x="-82"
                y="-54"
                width="164"
                height="108"
                rx="6"
                fill="#ffffff"
                stroke="#cbd5d7"
                strokeWidth="2"
              />
              <rect x="-74" y="-46" width="148" height="92" rx="3" fill="#eef6f7" />
            </g>
            <g transform="translate(160 124)">
              <defs>
                <clipPath id={clipId}>
                  <rect x="-74" y="-46" width="148" height="92" rx="3" />
                </clipPath>
              </defs>
              <rect
                x="-84"
                y="-56"
                width="168"
                height="112"
                rx="6"
                fill="#ffffff"
                stroke="#0d6b76"
                strokeWidth="2"
              />
              <image
                href={artHref}
                x="-74"
                y="-46"
                width="148"
                height="92"
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#${clipId})`}
              />
            </g>
          </g>
        )}

        {itemId === 'stickers' && (
          <g>
            {/* Backing sheet with 4 die-cut artwork stickers */}
            <rect
              x="64"
              y="28"
              width="192"
              height="184"
              rx="12"
              fill="#ffffff"
              stroke="#cbd5d7"
              strokeWidth="2"
            />
            <defs>
              <clipPath id={`${clipId}-a`}>
                <circle cx="118" cy="84" r="34" />
              </clipPath>
              <clipPath id={`${clipId}-b`}>
                <rect x="166" y="50" width="70" height="68" rx="14" />
              </clipPath>
              <clipPath id={`${clipId}-c`}>
                <rect x="84" y="132" width="76" height="58" rx="10" />
              </clipPath>
              <clipPath id={`${clipId}-d`}>
                <circle cx="204" cy="161" r="28" />
              </clipPath>
            </defs>
            <circle cx="118" cy="84" r="38" fill="#eef6f7" stroke="#0d6b76" strokeWidth="1.5" strokeDasharray="4 3" />
            <image href={artHref} x="82" y="48" width="72" height="72" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId}-a)`} />

            <rect x="162" y="46" width="78" height="76" rx="16" fill="#eef6f7" stroke="#0d6b76" strokeWidth="1.5" strokeDasharray="4 3" />
            <image href={artHref} x="166" y="50" width="70" height="68" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId}-b)`} />

            <rect x="80" y="128" width="84" height="66" rx="12" fill="#eef6f7" stroke="#0d6b76" strokeWidth="1.5" strokeDasharray="4 3" />
            <image href={artHref} x="84" y="132" width="76" height="58" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId}-c)`} />

            <circle cx="204" cy="161" r="32" fill="#eef6f7" stroke="#0d6b76" strokeWidth="1.5" strokeDasharray="4 3" />
            <image href={artHref} x="176" y="133" width="56" height="56" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId}-d)`} />
          </g>
        )}

        {itemId === 'bookmark' && (
          <g>
            {/* Tall bookmark with ribbon tassel */}
            <path d="M160 18 L150 42 L160 36 L170 42 Z" fill="#e8604a" />
            <defs>
              <clipPath id={clipId}>
                <rect x="128" y="46" width="64" height="162" rx="6" />
              </clipPath>
            </defs>
            <rect
              x="120"
              y="34"
              width="80"
              height="182"
              rx="10"
              fill="#ffffff"
              stroke="#0d6b76"
              strokeWidth="2.5"
            />
            <image
              href={artHref}
              x="128"
              y="46"
              width="64"
              height="162"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
            <circle cx="160" cy="48" r="5" fill="#f5f8f8" stroke="#0d6b76" strokeWidth="2" />
          </g>
        )}

        {itemId === 'notebook' && (
          <g>
            {/* Hardcover notebook with spine & elastic band */}
            <defs>
              <clipPath id={clipId}>
                <rect x="108" y="42" width="112" height="156" rx="4" />
              </clipPath>
            </defs>
            <rect
              x="92"
              y="30"
              width="138"
              height="180"
              rx="10"
              fill="#10282c"
            />
            <rect
              x="104"
              y="34"
              width="122"
              height="172"
              rx="7"
              fill="#ffffff"
              stroke="#0d6b76"
              strokeWidth="2"
            />
            <image
              href={artHref}
              x="108"
              y="42"
              width="112"
              height="156"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
            <rect x="208" y="32" width="8" height="176" fill="#e8604a" />
          </g>
        )}

        {itemId === 'tote' && (
          <g>
            {/* Canvas tote bag with handles */}
            <path
              d="M124 80 C124 34, 196 34, 196 80"
              fill="none"
              stroke="#d9cbb8"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M124 80 C124 34, 196 34, 196 80"
              fill="none"
              stroke="#b7a48a"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M92 78 L228 78 L236 212 C236 216 232 220 228 220 L92 220 C88 220 84 216 84 212 Z"
              fill="#f3ece0"
              stroke="#b7a48a"
              strokeWidth="2.5"
            />
            <defs>
              <clipPath id={clipId}>
                <rect x="108" y="102" width="104" height="94" rx="5" />
              </clipPath>
            </defs>
            <image
              href={artHref}
              x="108"
              y="102"
              width="104"
              height="94"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
            <rect
              x="108"
              y="102"
              width="104"
              height="94"
              rx="5"
              fill="none"
              stroke="#0d6b76"
              strokeWidth="1.5"
              opacity="0.6"
            />
          </g>
        )}

        {itemId === 'mug' && (
          <g>
            {/* Ceramic mug with handle */}
            <path
              d="M208 92 C248 92, 248 164, 208 164"
              fill="none"
              stroke="#ffffff"
              strokeWidth="18"
              strokeLinecap="round"
            />
            <path
              d="M208 92 C248 92, 248 164, 208 164"
              fill="none"
              stroke="#b8c9cc"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <rect
              x="92"
              y="62"
              width="124"
              height="136"
              rx="14"
              fill="#ffffff"
              stroke="#0d6b76"
              strokeWidth="2.5"
            />
            <ellipse cx="154" cy="64" rx="58" ry="8" fill="#e6f2f3" stroke="#0d6b76" strokeWidth="1.5" />
            <defs>
              <clipPath id={clipId}>
                <rect x="102" y="84" width="104" height="94" rx="6" />
              </clipPath>
            </defs>
            <image
              href={artHref}
              x="102"
              y="84"
              width="104"
              height="94"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
          </g>
        )}

        {itemId === 'magnet' && (
          <g>
            {/* Chunky bevelled fridge magnet */}
            <rect
              x="96"
              y="56"
              width="136"
              height="136"
              rx="18"
              fill="#c7d5d8"
            />
            <rect
              x="88"
              y="48"
              width="136"
              height="136"
              rx="18"
              fill="#ffffff"
              stroke="#0d6b76"
              strokeWidth="3"
            />
            <defs>
              <clipPath id={clipId}>
                <rect x="100" y="60" width="112" height="112" rx="10" />
              </clipPath>
            </defs>
            <image
              href={artHref}
              x="100"
              y="60"
              width="112"
              height="112"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
          </g>
        )}

        {itemId === 'poster' && (
          <g>
            {/* Framed A3 museum wall poster */}
            <rect
              x="94"
              y="22"
              width="132"
              height="196"
              rx="4"
              fill="#10282c"
            />
            <rect
              x="102"
              y="30"
              width="116"
              height="180"
              fill="#ffffff"
            />
            <defs>
              <clipPath id={clipId}>
                <rect x="110" y="38" width="100" height="142" />
              </clipPath>
            </defs>
            <image
              href={artHref}
              x="110"
              y="38"
              width="100"
              height="142"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
            <rect x="128" y="190" width="64" height="5" rx="2" fill="#0d6b76" opacity="0.65" />
            <rect x="142" y="199" width="36" height="3" rx="1.5" fill="#9fb2b6" />
          </g>
        )}

        {itemId === 'puzzle' && (
          <g>
            {/* Jigsaw puzzle grid printed with artwork */}
            <defs>
              <clipPath id={clipId}>
                <rect x="64" y="42" width="192" height="156" rx="10" />
              </clipPath>
            </defs>
            <rect
              x="60"
              y="38"
              width="200"
              height="164"
              rx="12"
              fill="#ffffff"
              stroke="#0d6b76"
              strokeWidth="2.5"
            />
            <image
              href={artHref}
              x="64"
              y="42"
              width="192"
              height="156"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
            {/* Simple puzzle piece grid lines */}
            <g stroke="#ffffff" strokeWidth="2.5" opacity="0.88" fill="none">
              <line x1="128" y1="42" x2="128" y2="198" />
              <line x1="192" y1="42" x2="192" y2="198" />
              <line x1="64" y1="94" x2="256" y2="94" />
              <line x1="64" y1="146" x2="256" y2="146" />
              <circle cx="128" cy="68" r="7" fill="#ffffff" />
              <circle cx="192" cy="120" r="7" fill="#ffffff" />
              <circle cx="96" cy="94" r="7" fill="#ffffff" />
              <circle cx="160" cy="146" r="7" fill="#ffffff" />
            </g>
          </g>
        )}

        {itemId === 'phone-case' && (
          <g>
            {/* Smartphone case with camera cutout */}
            <defs>
              <clipPath id={clipId}>
                <rect x="114" y="30" width="92" height="180" rx="18" />
              </clipPath>
            </defs>
            <rect
              x="108"
              y="24"
              width="104"
              height="192"
              rx="22"
              fill="#10282c"
              stroke="#0d6b76"
              strokeWidth="2.5"
            />
            <image
              href={artHref}
              x="114"
              y="30"
              width="92"
              height="180"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
            {/* Camera island */}
            <rect
              x="122"
              y="38"
              width="34"
              height="40"
              rx="10"
              fill="#10282c"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <circle cx="133" cy="50" r="5" fill="#2c4a50" />
            <circle cx="133" cy="66" r="5" fill="#2c4a50" />
            <circle cx="147" cy="58" r="3" fill="#e8604a" />
          </g>
        )}
      </svg>
    </div>
  );
}
