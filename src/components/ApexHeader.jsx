import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart, useUserCurrency } from '../context/CartContext';
import ApexMegaMenu from './ApexMegaMenu';

const getShopifyAsset = (key, fallback) => {
  if (typeof window !== 'undefined' && window.APEX_ASSETS?.[key]) return window.APEX_ASSETS[key];
  return fallback;
};

export function ApexLogoMark() {
  return (
    <svg className="apex-logo-icon" viewBox="0 0 2000 2000" fill="currentColor" aria-hidden="true">
      <path d="M 1022.0,1601.5 L 1018.5,1596.0 L 1015.5,1562.0 L 1001.5,1505.0 L 1000.5,1450.0 L 997.0,1447.5 L 972.0,1450.5 L 929.0,1448.5 L 905.0,1443.5 L 897.5,1434.0 L 895.5,1385.0 L 904.5,1338.0 L 903.5,1294.0 L 915.5,1236.0 L 916.0,1168.5 L 910.0,1170.5 L 866.0,1216.5 L 818.0,1249.5 L 764.0,1307.5 L 726.0,1339.5 L 684.0,1382.5 L 649.0,1405.5 L 620.5,1443.0 L 587.0,1473.5 L 574.5,1480.0 L 610.5,1430.0 L 628.5,1395.0 L 668.5,1351.0 L 737.5,1259.0 L 769.5,1196.0 L 857.5,1073.0 L 856.0,1067.5 L 851.0,1067.5 L 830.0,1074.5 L 821.5,1074.0 L 829.0,1063.5 L 847.5,1050.0 L 846.0,1047.5 L 813.0,1045.5 L 779.0,1050.5 L 745.0,1049.5 L 688.5,1108.0 L 647.5,1173.0 L 640.5,1189.0 L 636.5,1212.0 L 633.0,1215.5 L 528.0,1213.5 L 489.0,1217.5 L 432.0,1217.5 L 393.0,1214.5 L 380.0,1212.5 L 378.5,1204.0 L 398.5,1129.0 L 419.5,1088.0 L 434.5,1048.0 L 327.0,1043.5 L 287.0,1048.5 L 237.0,1041.5 L 222.0,1034.5 L 213.5,1025.0 L 208.5,1007.0 L 208.5,994.0 L 213.5,979.0 L 223.0,968.5 L 250.0,957.5 L 307.0,956.5 L 353.0,949.5 L 374.0,950.5 L 419.0,959.5 L 483.0,953.5 L 510.0,955.5 L 549.5,910.0 L 573.0,890.5 L 720.0,798.5 L 763.0,788.5 L 805.0,770.5 L 879.0,750.5 L 958.0,741.5 L 971.5,668.0 L 972.5,591.0 L 986.5,536.0 L 981.5,473.0 L 998.5,419.0 L 995.5,350.0 L 1000.5,303.0 L 1014.5,252.0 L 1013.5,173.0 L 1014.5,167.0 L 1017.0,164.5 L 1019.5,167.0 L 1022.5,183.0 L 1035.5,252.0 L 1042.5,359.0 L 1054.5,408.0 L 1053.5,452.0 L 1062.5,505.0 L 1063.5,568.0 L 1070.5,604.0 L 1068.5,656.0 L 1077.5,688.0 L 1080.5,732.0 L 1084.0,737.5 L 1189.0,753.5 L 1247.0,779.5 L 1301.0,794.5 L 1346.0,819.5 L 1383.0,828.5 L 1453.0,887.5 L 1496.0,910.5 L 1535.0,952.5 L 1556.0,952.5 L 1584.0,957.5 L 1689.0,951.5 L 1824.0,956.5 L 1840.0,962.5 L 1853.5,973.0 L 1862.5,988.0 L 1863.5,1002.0 L 1850.5,1031.0 L 1830.0,1041.5 L 1793.0,1042.5 L 1760.0,1049.5 L 1723.0,1044.5 L 1664.0,1049.5 L 1611.0,1048.5 L 1608.5,1051.0 L 1609.5,1059.0 L 1628.5,1094.0 L 1641.5,1132.0 L 1651.5,1170.0 L 1655.5,1201.0 L 1655.5,1210.0 L 1652.0,1213.5 L 1620.0,1216.5 L 1559.0,1213.5 L 1408.0,1214.5 L 1395.5,1196.0 L 1383.5,1158.0 L 1364.5,1122.0 L 1352.5,1106.0 L 1328.5,1085.0 L 1314.5,1062.0 L 1303.0,1049.5 L 1296.0,1045.5 L 1261.0,1048.5 L 1191.0,1045.5 L 1189.5,1049.0 L 1214.5,1070.0 L 1205.0,1071.5 L 1181.0,1066.5 L 1179.5,1072.0 L 1187.5,1090.0 L 1272.5,1194.0 L 1290.5,1228.0 L 1315.5,1256.0 L 1353.5,1318.0 L 1378.5,1347.0 L 1397.5,1385.0 L 1428.5,1413.0 L 1452.5,1456.0 L 1474.5,1487.0 L 1468.0,1485.5 L 1450.0,1471.5 L 1413.0,1430.5 L 1386.0,1414.5 L 1361.5,1386.0 L 1332.0,1360.5 L 1282.0,1306.5 L 1251.0,1285.5 L 1187.0,1217.5 L 1129.0,1166.5 L 1126.5,1169.0 L 1127.5,1216.0 L 1135.5,1280.0 L 1137.5,1345.0 L 1148.5,1429.0 L 1142.0,1440.5 L 1130.0,1443.5 L 1046.5,1449.0 L 1032.5,1499.0 L 1036.5,1556.0 L 1022.0,1601.5 Z" />
      <path d="M 762.0,722.5 L 755.0,722.5 L 746.5,715.0 L 717.5,671.0 L 677.5,625.0 L 634.5,557.0 L 597.5,506.0 L 572.5,478.0 L 565.5,467.0 L 564.5,462.0 L 567.0,461.5 L 604.0,488.5 L 711.0,589.5 L 738.0,609.5 L 780.0,648.5 L 827.5,697.0 L 826.0,704.5 L 762.0,722.5 Z" />
      <path d="M 1289.0,715.5 L 1279.0,715.5 L 1242.0,704.5 L 1211.0,699.5 L 1209.5,692.0 L 1227.0,676.5 L 1264.0,657.5 L 1339.0,578.5 L 1382.0,544.5 L 1425.5,501.0 L 1466.0,462.5 L 1466.5,467.0 L 1449.5,494.0 L 1422.5,527.0 L 1404.5,557.0 L 1376.5,598.0 L 1357.5,620.0 L 1342.5,647.0 L 1320.5,673.0 L 1302.5,703.0 L 1289.0,715.5 Z" />
      <path d="M 1534.0,855.5 L 1528.0,855.5 L 1508.0,844.5 L 1494.5,831.0 L 1493.5,826.0 L 1497.0,823.5 L 1718.0,778.5 L 1755.0,775.5 L 1755.5,778.0 L 1749.0,781.5 L 1631.0,818.5 L 1591.0,836.5 L 1560.0,844.5 L 1534.0,855.5 Z" />
      <path d="M 516.0,857.5 L 487.0,855.5 L 456.0,838.5 L 404.0,816.5 L 347.0,800.5 L 300.5,780.0 L 314.0,778.5 L 332.0,782.5 L 364.0,791.5 L 416.0,792.5 L 450.0,804.5 L 487.0,806.5 L 526.0,821.5 L 548.0,824.5 L 549.5,832.0 L 538.0,843.5 L 516.0,857.5 Z" />
    </svg>
  );
}

function ApexBrandLogo() {
  return (
    <>
      <img src={getShopifyAsset('brandLogoSymbol', '/assets/apex-logo-symbol.png')} alt="" aria-hidden="true" className="apex-logo-symbol" />
      <img src={getShopifyAsset('brandLogoWordmark', '/assets/apex-logo-wordmark.png')} alt="APEX by The ARC" className="apex-logo-image" />
    </>
  );
}

export default function ApexHeader({ 
  activeCategory = 'ALL', 
  onSelectCategory,
  onResetToMain
}) {
  const navigate = useNavigate();
  const { products = [], totalItems = 0, setCartOpen = () => {} } = useCart() || {};
  const currency = useUserCurrency();
  const [scrolled, setScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > 20);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleCategoryClick = (cat) => {
    if (onSelectCategory) {
      onSelectCategory(cat);
    } else {
      sessionStorage.setItem('apex_active_category', cat);
      navigate('/');
    }
    setMobileMenuOpen(false);
  };

  const handleLogoClick = (e) => {
    if (onResetToMain) {
      e.preventDefault();
      onResetToMain();
    } else {
      sessionStorage.setItem('apex_active_category', 'ALL');
      sessionStorage.removeItem('apex_storefront_scroll');
    }
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className={`apex-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="apex-header-container">
          <div className="apex-header-left-group">
            {/* Mobile Navigation Toggle Button */}
            <button
              type="button"
              className={`apex-mobile-nav-btn ${mobileMenuOpen ? 'active' : ''}`}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="apex-shared-mobile-drawer"
            >
              <span className="apex-hamburger-line"></span>
              <span className="apex-hamburger-line"></span>
            </button>

            <Link to="/" onClick={handleLogoClick} className="apex-logo">
              <ApexBrandLogo />
            </Link>

            <nav className="apex-header-nav-wrap">
              <button
                type="button"
                className="apex-mega-trigger"
                aria-expanded={megaMenuOpen}
                aria-haspopup="dialog"
                onClick={() => setMegaMenuOpen(prev => !prev)}
              >
                <span>Shop</span>
                <span aria-hidden="true" style={{ fontSize: '0.68rem' }}>{megaMenuOpen ? '−' : '+'}</span>
              </button>
              <ul className="apex-header-nav">
                <li>
                  <button
                    type="button"
                    className={`apex-nav-link-btn ${activeCategory === 'ALL' ? 'active' : ''}`}
                    onClick={() => handleCategoryClick('ALL')}
                  >
                    Collection
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={`apex-nav-link-btn ${activeCategory === 'T-SHIRTS' ? 'active' : ''}`}
                    onClick={() => handleCategoryClick('T-SHIRTS')}
                  >
                    T-Shirts
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={`apex-nav-link-btn ${activeCategory === 'OUTERWEAR' ? 'active' : ''}`}
                    onClick={() => handleCategoryClick('OUTERWEAR')}
                  >
                    Outerwear
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={`apex-nav-link-btn ${activeCategory === 'SHORTS' ? 'active' : ''}`}
                    onClick={() => handleCategoryClick('SHORTS')}
                  >
                    Bottomwear
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={`apex-nav-link-btn ${activeCategory === 'FOOTWEAR' ? 'active' : ''}`}
                    onClick={() => handleCategoryClick('FOOTWEAR')}
                  >
                    Footwear
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={`apex-nav-link-btn ${activeCategory === 'ACCESSORIES' ? 'active' : ''}`}
                    onClick={() => handleCategoryClick('ACCESSORIES')}
                  >
                    Objects
                  </button>
                </li>
              </ul>
            </nav>
          </div>

          {/* Top Right Icon-Led Utility Capsule */}
          <div className="apex-header-right">
            <a
              href="https://apexbythearc.in/account/login"
              className="apex-utility-btn apex-account-btn"
              aria-label="Account sign in"
              title="Account"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M5 20a7 7 0 0 1 14 0" /></svg>
              <span className="desktop-only">Account</span>
            </a>
            <button
              type="button"
              className="apex-cart-trigger apex-pill-btn-white"
              onClick={() => setCartOpen(true)}
              aria-label={`Open Shopping Bag (${totalItems} items)`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
              <span>Bag</span>
              {totalItems > 0 && <span className="apex-cart-pip">{totalItems}</span>}
            </button>
          </div>
        </div>
      </header>

      <ApexMegaMenu
        open={megaMenuOpen}
        onClose={() => setMegaMenuOpen(false)}
        products={products}
        activeCategory={activeCategory}
        onSelectCategory={handleCategoryClick}
        onSelectColorFamily={() => handleCategoryClick('ALL')}
      />

      {/* Mobile Slide-Out Drawer */}
      <div 
        id="apex-shared-mobile-drawer"
        className={`apex-mobile-drawer-bg ${mobileMenuOpen ? 'open' : ''}`} 
        onClick={() => setMobileMenuOpen(false)}
      >
        <div className="apex-mobile-drawer-sheet" onClick={e => e.stopPropagation()}>
          <div className="apex-mobile-drawer-head">
            <Link to="/" onClick={handleLogoClick} className="apex-logo">
              <ApexBrandLogo />
            </Link>
            <button 
              type="button" 
              className="apex-modal-x" 
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              &times;
            </button>
          </div>

          <div className="apex-mobile-drawer-body">
            <div className="apex-mobile-drawer-sec-label">Navigation</div>
            <ul className="apex-mobile-drawer-links">
              <li>
                <button
                  type="button"
                  className={`apex-mobile-nav-cat-btn ${activeCategory === 'ALL' ? 'active' : ''}`}
                  onClick={() => handleCategoryClick('ALL')}
                >
                  All Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`apex-mobile-nav-cat-btn ${activeCategory === 'T-SHIRTS' ? 'active' : ''}`}
                  onClick={() => handleCategoryClick('T-SHIRTS')}
                >
                  T-Shirts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`apex-mobile-nav-cat-btn ${activeCategory === 'OUTERWEAR' ? 'active' : ''}`}
                  onClick={() => handleCategoryClick('OUTERWEAR')}
                >
                  Outerwear &amp; Bombers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`apex-mobile-nav-cat-btn ${activeCategory === 'SHORTS' ? 'active' : ''}`}
                  onClick={() => handleCategoryClick('SHORTS')}
                >
                  Bottomwear
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`apex-mobile-nav-cat-btn ${activeCategory === 'FOOTWEAR' ? 'active' : ''}`}
                  onClick={() => handleCategoryClick('FOOTWEAR')}
                >
                  Footwear &amp; Sneakers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`apex-mobile-nav-cat-btn ${activeCategory === 'ACCESSORIES' ? 'active' : ''}`}
                  onClick={() => handleCategoryClick('ACCESSORIES')}
                >
                  Accessories
                </button>
              </li>
            </ul>

            <div className="apex-mobile-drawer-sec-label" style={{ marginTop: '1.5rem' }}>Links</div>
            <ul className="apex-mobile-drawer-links">
              <li>
                <a 
                  href="https://thearc-rev.online" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="apex-mobile-nav-link"
                >
                  The ARC Universe ↗
                </a>
              </li>
              <li>
                <Link to="/contact" className="apex-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/refunds" className="apex-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                  Refunds &amp; Cancellations
                </Link>
              </li>
              <li>
                <Link to="/terms" className="apex-mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
