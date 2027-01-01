'use client';

import React, { useState } from 'react';
import Pagination from './Pagination';
import TableLoader from './TableLoader';
import { Search, FolderSearch } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export interface ServerPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  pageSize?: number;
  pageSizeOptions?: number[];
  emptyMessage?: React.ReactNode;
  isLoading?: boolean;
  searchPlaceholder?: string;
  searchFilterKeys?: (keyof T)[];
  headerActions?: React.ReactNode;
  rowClassName?: (row: T) => string;
  /** When provided, DataTable skips client-side slicing and delegates pagination to the caller */
  serverPagination?: ServerPaginationProps;
  /** Callback triggered when search input changes */
  onSearchChange?: (term: string) => void;
  /** Controlled search value from parent */
  searchValue?: string;
  /** When true, search is handled dynamically by server and client-side filtering/slicing is bypassed */
  serverSearch?: boolean;
  /** Minimum duration in milliseconds the loader remains visible (defaults to 1500ms) */
  minLoadingDurationMs?: number;
  /** Maximum height constraint for table scroll container (e.g. '520px', 'max-h-[520px]', '60vh'). Defaults to '520px' */
  maxHeight?: string | number;
  /** Fixed height for table scroll container if constant height is preferred */
  height?: string | number;
  /** Optional custom class name for the table container */
  tableContainerClassName?: string;
}

export default function DataTable<T>({
  columns,
  data,
  keyExtractor,
  pageSize = 5,
  pageSizeOptions,
  emptyMessage = 'No records found',
  isLoading: externalLoading = false,
  searchPlaceholder,
  searchFilterKeys,
  headerActions,
  rowClassName,
  serverPagination,
  onSearchChange,
  searchValue,
  serverSearch,
  minLoadingDurationMs = 1500,
  maxHeight,
  height,
  tableContainerClassName,
}: DataTableProps<T>) {
  const [internalPageSize, setInternalPageSize] = useState(pageSize);
  const effectivePageSize = internalPageSize || pageSize || 5;

  const [currentPage, setCurrentPage] = useState(1);
  const [internalSearchTerm, setInternalSearchTerm] = useState('');

  // Sync pageSize prop when changed externally
  React.useEffect(() => {
    setInternalPageSize(pageSize);
  }, [pageSize]);

  // Guarantee loader displays for at least minLoadingDurationMs on actual external async loads
  const [minLoaderActive, setMinLoaderActive] = useState(false);
  const loadingStartTimeRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (externalLoading) {
      loadingStartTimeRef.current = Date.now();
      setMinLoaderActive(true);
    } else if (loadingStartTimeRef.current !== null) {
      const elapsed = Date.now() - loadingStartTimeRef.current;
      const remainingTime = Math.max(0, minLoadingDurationMs - elapsed);

      const timer = setTimeout(() => {
        setMinLoaderActive(false);
        loadingStartTimeRef.current = null;
      }, remainingTime);

      return () => clearTimeout(timer);
    }
  }, [externalLoading, minLoadingDurationMs]);

  const searchTerm = searchValue !== undefined ? searchValue : internalSearchTerm;

  // Filter data by search query if keys are provided or search term exists
  const filteredData = React.useMemo(() => {
    if (!searchTerm.trim()) return data;
    const term = searchTerm.toLowerCase().trim();
    const words = term.split(/\s+/).filter(Boolean);

    return data.filter((item) => {
      if (searchFilterKeys && searchFilterKeys.length > 0) {
        // Direct substring check on any key
        const singleKeyMatch = searchFilterKeys.some((k) => {
          const val = item[k];
          return val !== null && val !== undefined && String(val).toLowerCase().includes(term);
        });
        if (singleKeyMatch) return true;

        // If multiple words (e.g., "Firstname Lastname" or "Make Model"), verify all words match across key fields
        if (words.length > 1) {
          const combinedKeysText = searchFilterKeys
            .map((k) => {
              const val = item[k];
              return val !== null && val !== undefined ? String(val).toLowerCase() : '';
            })
            .join(' ');
          return words.every((word) => combinedKeysText.includes(word));
        }

        return false;
      }

      // Fallback: search across all non-null scalar values in item
      const allVals = Object.values(item as Record<string, unknown>)
        .filter((val) => val !== null && val !== undefined && typeof val !== 'object')
        .map((val) => String(val).toLowerCase())
        .join(' ');

      if (allVals.includes(term)) return true;
      if (words.length > 1) {
        return words.every((word) => allVals.includes(word));
      }
      return false;
    });
  }, [data, searchTerm, searchFilterKeys]);

  // Auto-reset current page to 1 whenever data or search filter updates
  React.useEffect(() => {
    setCurrentPage(1);
  }, [data, searchTerm]);

  // Handle Search Input Change
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (searchValue === undefined) {
      setInternalSearchTerm(val);
    }
    onSearchChange?.(val);
    setCurrentPage(1);
  };

  // Server-side vs client-side calculations
  const isServerPaginated = !!serverPagination;
  const isServerSearch = isServerPaginated && (!!onSearchChange || !!serverSearch);
  const isSearching = !isServerSearch && !!searchTerm.trim();

  const totalItems = isServerPaginated
    ? (isSearching ? filteredData.length : serverPagination!.totalItems)
    : filteredData.length;

  const totalPages = isServerPaginated
    ? (isSearching ? Math.ceil(totalItems / effectivePageSize) || 1 : serverPagination!.totalPages)
    : Math.ceil(totalItems / effectivePageSize) || 1;

  // Always clamp effectivePage within valid range [1, totalPages]
  const effectivePage = isServerPaginated
    ? (isSearching ? 1 : serverPagination!.currentPage)
    : Math.max(1, Math.min(currentPage, totalPages));

  // Instant in-memory slicing
  const currentData = React.useMemo(() => {
    if (isServerPaginated && !isSearching) {
      return data;
    }
    const startIndex = (effectivePage - 1) * effectivePageSize;
    return filteredData.slice(startIndex, startIndex + effectivePageSize);
  }, [isServerPaginated, isSearching, data, filteredData, effectivePage, effectivePageSize]);

  // Clean, instant page change handler
  const handlePageChange = (page: number) => {
    const validPage = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(validPage);
  };

  const handleEffectivePageChange = (page: number) => {
    if (isServerPaginated) {
      serverPagination!.onPageChange(page);
    } else {
      handlePageChange(page);
    }
  };

  const showLoader = externalLoading || minLoaderActive;

  const isTailwindMaxHeight = typeof maxHeight === 'string' && maxHeight.startsWith('max-h-');
  const isTailwindHeight = typeof height === 'string' && height.startsWith('h-');

  const containerStyle: React.CSSProperties = {
    ...(height && !isTailwindHeight ? { height: typeof height === 'number' ? `${height}px` : height } : {}),
    ...(maxHeight && !isTailwindMaxHeight ? { maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight } : {}),
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_0_rgb(0_0_0/0.05),0_1px_2px_-1px_rgb(0_0_0/0.05)] isolate">
      {/* Table Header Bar with Search & Actions */}
      {(searchPlaceholder !== undefined || headerActions) && (
        <div className="px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-[#e5e7eb] w-full bg-white">
          {searchPlaceholder !== undefined && (
            <div className="relative w-full sm:w-80 shrink-0">
              <Search className="w-4 h-4 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={handleSearch}
                className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#e5e7eb] rounded-lg text-[#111827] placeholder:text-[#6b7280] focus:outline-none focus:border-[#023526] focus:ring-2 focus:ring-[#023526]/15 transition-shadow"
              />
            </div>
          )}

          {headerActions && <div className="flex-1 w-full flex items-center justify-end">{headerActions}</div>}
        </div>
      )}

      {/* Table Container - Full height, horizontal scroll only when needed */}
      <div
        className={`relative overflow-x-auto w-full min-h-[160px] ${tableContainerClassName || ''}`}
      >
        {/* Scoped Table Loader Overlay: only when refreshing existing rows */}
        {showLoader && currentData.length > 0 && (
          <TableLoader message="Updating records..." className="top-[41px]" />
        )}

        <table className="data-table w-full text-left text-sm text-[#111827] border-collapse">
          <thead className="bg-[#f3f4f6]/50 border-b border-[#e5e7eb] text-[#6b7280] font-semibold uppercase tracking-[0.04em] text-[11px] select-none">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-3 px-4 font-semibold bg-[#f9fafb] whitespace-nowrap ${col.className || ''} ${col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left'
                    }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-[#111827] bg-white font-normal">
            {currentData.length === 0 && showLoader ? (
              Array.from({ length: 5 }).map((_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`} className="border-b border-[#e5e7eb] last:border-0">
                  {columns.map((col, colIdx) => (
                    <td key={`${col.key}-${rowIdx}`} className="px-4 py-3.5">
                      <div
                        className={`h-3.5 rounded-md bg-[#e5e7eb]/80 animate-pulse ${
                          colIdx === 0
                            ? 'w-24'
                            : colIdx === columns.length - 1
                              ? 'w-16 ml-auto'
                              : rowIdx % 2 === 0
                                ? 'w-28'
                                : 'w-20'
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : currentData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 px-4 text-center">
                  {!showLoader && (
                    <div className="flex flex-col items-center gap-2 py-4 max-w-md mx-auto select-none">
                      <FolderSearch className="w-8 h-8 text-[#6b7280]/40" />
                      <div className="space-y-1">
                        <h4 className="text-sm font-medium text-[#111827]">
                          No Matching Data Records Found
                        </h4>
                        <div className="text-sm text-[#6b7280]">
                          {emptyMessage}
                        </div>
                      </div>
                      {searchTerm.trim() && (
                        <button
                          onClick={() => {
                            if (searchValue === undefined) setInternalSearchTerm('');
                            onSearchChange?.('');
                          }}
                          className="px-3.5 py-1.5 bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#374151] text-xs font-medium rounded-lg transition-colors border border-[#e5e7eb] mt-1"
                        >
                          Clear Search Query
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              currentData.map((row) => {
                const customRowClass = rowClassName ? rowClassName(row) : '';
                return (
                  <tr
                    key={keyExtractor(row)}
                    className={`border-b border-[#e5e7eb] last:border-0 transition-colors ${customRowClass || 'hover:bg-[#f3f4f6]/50'}`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 align-middle ${col.className || ''} ${col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                          }`}
                      >
                        {col.render
                          ? col.render(row)
                          : (row as Record<string, unknown>)[col.key] !== undefined
                            ? String((row as Record<string, unknown>)[col.key])
                            : null}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalItems > 0 && (
        <div className="px-5 py-3.5 border-t border-[#e5e7eb] bg-white">
          <Pagination
            currentPage={effectivePage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={effectivePageSize}
            onPageChange={handleEffectivePageChange}
            pageSizeOptions={pageSizeOptions}
            onPageSizeChange={(newSize) => {
              setInternalPageSize(newSize);
              setCurrentPage(1);
              if (serverPagination?.onPageSizeChange) {
                serverPagination.onPageSizeChange(newSize);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
