import { Link } from 'react-router-dom';
import { ArrowRight, LayoutGrid, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/**
 * Shared RTL layout wrapper for the Admin Portal pages.
 */
export default function AdminLayout({
  children,
  title,
  subtitle,
  footerLabel,
  showBackButton = true,
  showHubLink = true,
  maxWidthClass = 'max-w-6xl',
  mainClassName = 'flex-1 w-full mx-auto p-4 sm:p-8 space-y-6',
  headerActions = null,
}) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div
      dir="rtl"
      className="min-h-screen flex flex-col justify-between bg-slate-50 text-slate-900 dark:bg-[#070b14] dark:text-slate-100 transition-colors"
    >
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#080e1c]/95 backdrop-blur-md border-b border-slate-200 dark:border-clubNavy-borderDark px-3.5 sm:px-6 lg:px-8 py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {showBackButton && (
              <Link
                to="/admin"
                className="p-2 rounded-xl bg-slate-100 dark:bg-[#131e3a] hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition shrink-0"
                title="الرجوع للبوابة الرئيسية"
              >
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <img
              src="./logo.png"
              alt="شعار النادي"
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xs sm:text-base font-bold text-slate-900 dark:text-white whitespace-nowrap">
                  {title}
                </h1>
                <span className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-extrabold bg-gold-500/10 text-gold-600 dark:text-gold-400 border border-gold-500/20 whitespace-nowrap">
                  فرع صور
                </span>
              </div>
              {subtitle && (
                <p className="hidden sm:block text-[11px] text-slate-400 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {headerActions}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="تبديل المظهر"
              title="تبديل المظهر"
              className="flex items-center justify-center p-0 sm:px-3 sm:py-1.5 w-8 h-8 sm:w-auto sm:h-auto rounded-xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-100 dark:bg-[#131e3a] hover:border-gold-500/50 text-xs font-semibold transition shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Moon className="w-4 h-4 text-blue-400" />
              ) : (
                <Sun className="w-4 h-4 text-gold-500" />
              )}
              <span className="hidden sm:inline mr-1.5">{isDark ? 'الليلي' : 'النهاري'}</span>
            </button>

            {showHubLink && (
              <Link
                to="/admin"
                title="البوابة المركزية"
                className="flex items-center justify-center gap-1.5 p-0 sm:px-3 sm:py-1.5 w-8 h-8 sm:w-auto sm:h-auto rounded-xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-100 dark:bg-[#131e3a] hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">البوابة المركزية</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className={`${maxWidthClass} ${mainClassName}`}>{children}</main>

      <footer className="p-4 border-t border-slate-200 dark:border-clubNavy-borderDark text-[11px] text-slate-500 text-center">
        نادي الوفاء — الجامعة اللبنانية الدولية في صور • {footerLabel}
      </footer>
    </div>
  );
}
