import React, { useEffect, useRef } from 'react';
import { getAvailableColorFamilies, getAvailableMenuCategories } from '../utils/catalogFilters';

/**
 * Bluorng-inspired rounded floating mega-menu panel rendered directly below
 * the capsule header. Shows only categories & color families backed by live
 * Shopify product data. Closes on Escape, outside click, or selection.
 */
export default function ApexMegaMenu({
  open,
  onClose,
  products = [],
  activeCategory = 'ALL',
  activeColorFamily = 'ALL',
  onSelectCategory,
  onSelectColorFamily,
  onOpenObjects,
  objectsCount = 0,
}) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const handleMouseDown = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target) && !e.target.closest?.('.apex-mega-trigger')) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const counts = getAvailableMenuCategories(products);
  const colorFamilies = getAvailableColorFamilies(
    products.filter(p => p.category !== 'Stationery' && p.category !== 'Digital')
  );

  const pickCategory = (cat) => {
    onSelectColorFamily?.('ALL');
    onSelectCategory?.(cat);
    onClose();
  };

  const pickColor = (key) => {
    onSelectCategory?.('ALL');
    onSelectColorFamily?.(key);
    onClose();
  };

  return (
    <div className="apex-mega-overlay" role="dialog" aria-label="Browse APEX catalog">
      <div className="apex-mega-panel" ref={panelRef}>
        <button
          type="button"
          className="apex-mega-close"
          onClick={onClose}
          aria-label="Close menu"
        >
          &times;
        </button>

        <div className="apex-mega-grid">
          {/* Featured column */}
          <div className="apex-mega-col apex-mega-col-featured">
            <button
              type="button"
              className={`apex-mega-featured-link ${activeCategory === 'ALL' && activeColorFamily === 'ALL' ? 'active' : ''}`}
              onClick={() => pickCategory('ALL')}
            >
              Drop 001 Collection <span className="apex-mega-count">({counts.all})</span>
            </button>
            <button
              type="button"
              className="apex-mega-featured-link"
              onClick={() => pickCategory('OUTERWEAR')}
            >
              Statement Outerwear <span className="apex-mega-count">({counts.outerwear})</span>
            </button>
            <button
              type="button"
              className="apex-mega-featured-link"
              onClick={() => pickCategory('T-SHIRTS')}
            >
              Heavyweight Tees <span className="apex-mega-count">({counts.tshirts})</span>
            </button>
            {objectsCount > 0 && (
              <button
                type="button"
                className="apex-mega-featured-link apex-mega-featured-accent"
                onClick={() => {
                  onOpenObjects?.();
                  onClose();
                }}
              >
                Objects &amp; Stationery <span className="apex-mega-count">({objectsCount})</span>
              </button>
            )}
          </div>

          {/* Real populated category pill groups */}
          <div className="apex-mega-col">
            <div className="apex-mega-heading">Tops &amp; Layers</div>
            <div className="apex-mega-pills">
              {counts.tshirts > 0 && (
                <button
                  type="button"
                  className={`apex-mega-pill ${activeCategory === 'T-SHIRTS' ? 'active' : ''}`}
                  onClick={() => pickCategory('T-SHIRTS')}
                >
                  T-Shirts ({counts.tshirts})
                </button>
              )}
              {counts.outerwear > 0 && (
                <button
                  type="button"
                  className={`apex-mega-pill ${activeCategory === 'OUTERWEAR' ? 'active' : ''}`}
                  onClick={() => pickCategory('OUTERWEAR')}
                >
                  Outerwear ({counts.outerwear})
                </button>
              )}
            </div>
          </div>

          {(counts.shorts > 0 || counts.footwear > 0 || counts.accessories > 0) && (
            <div className="apex-mega-col">
              <div className="apex-mega-heading">More Categories</div>
              <div className="apex-mega-pills">
                {counts.shorts > 0 && (
                  <button type="button" className="apex-mega-pill" onClick={() => pickCategory('SHORTS')}>
                    Bottoms ({counts.shorts})
                  </button>
                )}
                {counts.footwear > 0 && (
                  <button type="button" className="apex-mega-pill" onClick={() => pickCategory('FOOTWEAR')}>
                    Footwear ({counts.footwear})
                  </button>
                )}
                {counts.accessories > 0 && (
                  <button type="button" className="apex-mega-pill" onClick={() => pickCategory('ACCESSORIES')}>
                    Accessories ({counts.accessories})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Shop by Color capsule swatches (only real populated families) */}
          {colorFamilies.length > 0 && (
            <div className="apex-mega-col apex-mega-col-colors">
              <div className="apex-mega-heading">Shop by color</div>
              <div className="apex-mega-color-grid">
                {colorFamilies.map(fam => (
                  <button
                    key={fam.key}
                    type="button"
                    className={`apex-mega-color-pill ${activeColorFamily === fam.key ? 'active' : ''}`}
                    onClick={() => pickColor(fam.key)}
                  >
                    <span className="apex-mega-color-label">{fam.label}</span>
                    <span className="apex-mega-color-dots" aria-hidden="true">
                      {fam.dots.map((hex, i) => (
                        <span key={i} className="apex-mega-color-dot" style={{ backgroundColor: hex }} />
                      ))}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
