
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  HeartPulse,
  Heart,
  LayoutDashboard,
  FileBarChart,
  History,
  CalendarDays,
  LogOut,
  Pencil,
  Trash2,
  X,
  Search,
  RefreshCw,
  Droplets,
  ClipboardList,
} from "lucide-react";
import Swal from "sweetalert2";
import api from "../services/api";

type ReadingSlot =
  | "MORNING_FASTING"
  | "AFTER_BREAKFAST"
  | "AFTER_LUNCH"
  | "AFTER_DINNER";

interface Reading {
  id: string;
  date: string | Date;
  slot: ReadingSlot;
  value: number;
  createdAt?: string;
}

interface EditForm {
  date: string;
  slot: ReadingSlot;
  value: string;
}

const slots: { value: ReadingSlot; label: string }[] = [
  { value: "MORNING_FASTING", label: "Morning fasting" },
  { value: "AFTER_BREAKFAST", label: "After breakfast" },
  { value: "AFTER_LUNCH", label: "After lunch" },
  { value: "AFTER_DINNER", label: "After dinner" },
];

const getToday = () => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const getDateKey = (date: string | Date) => {
  if (date instanceof Date) {
    return date.toISOString().slice(0, 10);
  }

  return date.slice(0, 10);
};

const formatDate = (date: string | Date) => {
  return new Date(`${getDateKey(date)}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
};

const getSlotLabel = (slot: ReadingSlot) => {
  return slots.find((item) => item.value === slot)?.label || slot;
};

const extractReadings = (payload: unknown): Reading[] => {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const body = payload as Record<string, unknown>;

  if (Array.isArray(body.data)) {
    return body.data as Reading[];
  }

  if (Array.isArray(body.readings)) {
    return body.readings as Reading[];
  }

  if (body.data && typeof body.data === "object") {
    const nested = body.data as Record<string, unknown>;

    if (Array.isArray(nested.readings)) {
      return nested.readings as Reading[];
    }
  }

  return [];
};

const ReadingHistory = () => {
  const navigate = useNavigate();
  const today = getToday();

  const [readings, setReadings] = useState<Reading[]>([]);
  const [dateFilter, setDateFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editingReading, setEditingReading] =
    useState<Reading | null>(null);

  const [editForm, setEditForm] = useState<EditForm>({
    date: "",
    slot: "MORNING_FASTING",
    value: "",
  });

  const [editError, setEditError] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Fetch readings without updating state inside the function.
  const fetchReadings = useCallback(async (): Promise<Reading[]> => {
    const response = await api.get("/readings");
    return extractReadings(response.data);
  }, []);

  // Load readings when the page opens.
  useEffect(() => {
    let isActive = true;

    const loadReadings = async () => {
      try {
        const data = await fetchReadings();

        if (isActive) {
          setReadings(data);
          setError("");
        }
      } catch (err: unknown) {
        if (!isActive) return;

        if (axios.isAxiosError(err)) {
          if (err.response?.status === 401) {
            localStorage.removeItem("token");
            navigate("/login", { replace: true });
            return;
          }

          setError(
            err.response?.data?.message ||
              "Unable to load reading history. Please try again."
          );
        } else {
          setError("Unable to load reading history.");
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadReadings();

    return () => {
      isActive = false;
    };
  }, [fetchReadings, navigate]);

  // Filter and sort readings.
  const filteredReadings = useMemo(() => {
    return [...readings]
      .filter((reading) => {
        return (
          !dateFilter ||
          getDateKey(reading.date) === dateFilter
        );
      })
      .sort((a, b) => {
        const dateComparison = getDateKey(b.date).localeCompare(
          getDateKey(a.date)
        );

        if (dateComparison !== 0) {
          return dateComparison;
        }

        return (b.createdAt || "").localeCompare(a.createdAt || "");
      });
  }, [readings, dateFilter]);

  // Calculate average.
  const average = useMemo(() => {
    if (filteredReadings.length === 0) {
      return "--";
    }

    const total = filteredReadings.reduce(
      (sum, reading) => sum + reading.value,
      0
    );

    return (total / filteredReadings.length).toFixed(1);
  }, [filteredReadings]);

  // Open edit form.
  const handleEdit = (reading: Reading) => {
    setEditingReading(reading);

    setEditForm({
      date: getDateKey(reading.date),
      slot: reading.slot,
      value: String(reading.value),
    });

    setEditError("");
    setSuccess("");
  };

  // Update a reading.
  const handleUpdate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEditError("");

    if (!editingReading) {
      return;
    }

    const glucoseValue = Number(editForm.value);

    if (!editForm.date || editForm.date > today) {
      setEditError("Future dates are not allowed.");
      return;
    }

    if (
      !Number.isInteger(glucoseValue) ||
      glucoseValue < 40 ||
      glucoseValue > 600
    ) {
      setEditError("Enter a whole number between 40 and 600 mg/dL.");
      return;
    }

    try {
      const duplicate = readings.some(
        (reading) =>
          reading.id !== editingReading.id &&
          getDateKey(reading.date) === editForm.date &&
          reading.slot === editForm.slot
      );

      if (duplicate) {
        setEditError(
          `A reading for ${getSlotLabel(editForm.slot)} already exists on ${formatDate(editForm.date)}.`
        );
        return;
      }

      setIsUpdating(true);

      await api.put(`/readings/${editingReading.id}`, {
        date: editForm.date,
        slot: editForm.slot,
        value: glucoseValue,
      });

      const updatedReadings = await fetchReadings();
      setReadings(updatedReadings);

      setEditingReading(null);
      setSuccess("Reading updated successfully.");
      setError("");
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login", { replace: true });
          return;
        }

        setEditError(
          err.response?.data?.message ||
            "Unable to update this reading. Please try again."
        );
      } else {
        setEditError("Something went wrong while updating.");
      }
    } finally {
      setIsUpdating(false);
    }
  };

  // Delete a reading.
  const handleDelete = async (reading: Reading) => {
    const confirmed = window.confirm(
      `Delete the ${getSlotLabel(reading.slot)} reading of ${reading.value} mg/dL?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(reading.id);
      setError("");
      setSuccess("");

      await api.delete(`/readings/${reading.id}`);

      setReadings((previous) =>
        previous.filter((item) => item.id !== reading.id)
      );

      setSuccess("Reading deleted successfully.");
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login", { replace: true });
          return;
        }

        setError(
          err.response?.data?.message ||
            "Unable to delete this reading."
        );
      } else {
        setError("Something went wrong while deleting.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  // Retry loading readings.
  const handleRetry = async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await fetchReadings();
      setReadings(data);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login", { replace: true });
          return;
        }

        setError(
          err.response?.data?.message ||
            "Unable to load reading history. Please try again."
        );
      } else {
        setError("Unable to load reading history.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      icon: "question",
      title: "Sign out?",
      text: "Are you sure you want to sign out of Sweety?",
      showCancelButton: true,
      confirmButtonText: "Yes, sign out",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#493023",
      cancelButtonColor: "#BDA58D",
      background: "#FFFCF8",
      color: "#493023",
      iconColor: "#87634B",
      buttonsStyling: true,
      customClass: {
        popup: "rounded-2xl",
        title: "font-serif",
        confirmButton: "rounded-lg px-5 py-2",
        cancelButton: "rounded-lg px-5 py-2",
      },
    });

    if (!result.isConfirmed) {
      return;
    }

    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F8F4ED] text-[#493023]">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden w-[245px] shrink-0 flex-col bg-[#493023] px-6 py-7 text-[#FFF9F2] lg:flex">
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#BDA58D]/50">
              <HeartPulse size={22} />
            </div>

            <div>
              <h1 className="font-serif text-2xl">Sweety</h1>
              <p className="text-[8px] uppercase tracking-[0.2em] text-[#D7C2AA]">
                Health companion
              </p>
            </div>
          </div>

          <p className="mb-4 text-[9px] font-medium uppercase tracking-[0.2em] text-[#C3AA91]">
            Workspace
          </p>

          <nav className="space-y-2">
            <Link
              to="/dashboard"
              className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-[#E0CDBB] transition hover:bg-[#5A3E2D]"
            >
              <LayoutDashboard size={17} />
              Overview
            </Link>

            <Link
              to="/reports"
              className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-[#E0CDBB] transition hover:bg-[#5A3E2D]"
            >
              <FileBarChart size={17} />
              Reports
            </Link>

            <Link
              to="/history"
              className="flex items-center gap-3 rounded-lg bg-[#6A4C38] px-4 py-3 text-sm text-white"
            >
              <History size={17} />
              Reading history
            </Link>
          </nav>

          <div className="mt-auto rounded-xl border border-[#856B56]/60 bg-[#553A2A] p-4">
            <Heart size={18} className="mb-3 text-[#E8D5C0]" />

            <p className="font-serif text-base italic">
              Small steps. Meaningful progress.
            </p>

            <p className="mt-2 text-[10px] leading-5 text-[#D9C6B4]">
              Every reading is part of your health journey.
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="mt-5 flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-[#E0CDBB] transition hover:bg-[#5A3E2D]"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1">
          {/* TOP BAR */}
          <header className="sticky top-0 z-10 border-b border-[#E9DFD2] bg-[#FFFCF8]/95 px-5 py-4 backdrop-blur sm:px-8 lg:px-10">
            <div className="mx-auto flex max-w-[1400px] items-center justify-between">
              <div className="flex items-center gap-2 lg:hidden">
                <div className="rounded-lg bg-[#493023] p-2 text-white">
                  <HeartPulse size={19} />
                </div>

                <span className="font-serif text-xl">Sweety</span>
              </div>

              <p className="hidden text-xs text-[#8E7A68] lg:block">
                Your personal health space
              </p>

              <button
                onClick={handleLogout}
                aria-label="Sign out"
                className="rounded-lg p-2 text-[#79543D] transition hover:bg-[#F1E8DE] lg:hidden"
              >
                <LogOut size={18} />
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-[1400px] space-y-7 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
            {/* INTRO */}
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#99765D]">
                Your personal records
              </p>

              <h2 className="font-serif text-3xl text-[#493023] sm:text-4xl">
                Reading history
              </h2>

              <p className="mt-2 text-sm text-[#89796C]">
                Review, update and manage your recorded glucose readings.
              </p>
            </section>

            {/* SUMMARY CARDS */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#8B7A6C]">Total records</p>
                  <ClipboardList size={18} className="text-[#87634B]" />
                </div>

                <p className="mt-4 font-serif text-3xl text-[#493023]">
                  {isLoading ? "—" : filteredReadings.length}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#8B7A6C]">Average glucose</p>
                  <Droplets size={18} className="text-[#87634B]" />
                </div>

                <p className="mt-4 font-serif text-3xl text-[#493023]">
                  {isLoading ? "—" : average}
                </p>

                <p className="mt-1 text-[10px] text-[#A18E7D]">mg/dL</p>
              </div>

              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#8B7A6C]">Showing</p>
                  <CalendarDays size={18} className="text-[#87634B]" />
                </div>

                <p className="mt-4 font-serif text-xl text-[#493023]">
                  {dateFilter ? formatDate(dateFilter) : "All dates"}
                </p>
              </div>
            </section>

            {/* FILTER AND HISTORY */}
            <section className="rounded-2xl border border-[#E9DFD2] bg-white p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-serif text-xl text-[#493023]">
                    Your glucose records
                  </h3>

                  <p className="mt-1 text-[11px] text-[#948375]">
                    Select a date to filter your reading history.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 rounded-lg border border-[#E5D6C7] bg-[#FBF7F2] px-3 py-2.5">
                    <CalendarDays size={16} className="text-[#87634B]" />

                    <input
                      type="date"
                      value={dateFilter}
                      max={today}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="bg-transparent text-xs text-[#493023] outline-none"
                      aria-label="Filter readings by date"
                    />
                  </div>

                  {dateFilter && (
                    <button
                      onClick={() => setDateFilter("")}
                      className="rounded-lg border border-[#E5D6C7] px-3 py-2.5 text-xs text-[#79543D] hover:bg-[#F4ECE2]"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
              </div>

              {/* MESSAGES */}
              {error && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  <span>{error}</span>

                  <button
                    onClick={handleRetry}
                    className="flex items-center gap-2 font-semibold"
                  >
                    <RefreshCw size={14} />
                    Retry
                  </button>
                </div>
              )}

              {success && (
                <p
                  role="status"
                  className="mt-5 rounded-lg bg-[#F0F2E9] px-4 py-3 text-xs text-[#52613D]"
                >
                  {success}
                </p>
              )}

              {/* TABLE */}
              {isLoading ? (
                <div className="flex h-48 items-center justify-center text-sm text-[#A18E7D]">
                  Loading your reading history...
                </div>
              ) : filteredReadings.length === 0 ? (
                <div className="flex min-h-[230px] flex-col items-center justify-center text-center">
                  <div className="mb-3 rounded-full bg-[#F4ECE2] p-4 text-[#89664C]">
                    <Search size={25} />
                  </div>

                  <h4 className="font-serif text-lg text-[#493023]">
                    No readings found
                  </h4>

                  <p className="mt-2 max-w-sm text-xs leading-5 text-[#948375]">
                    {dateFilter
                      ? "There are no readings recorded for this date."
                      : "Your glucose reading history will appear here after you add readings."}
                  </p>

                  <button
                    onClick={() => navigate("/dashboard")}
                    className="mt-4 rounded-lg bg-[#493023] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#654632]"
                  >
                    Add a reading
                  </button>
                </div>
              ) : (
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left">
                    <thead>
                      <tr className="border-b border-[#EAE0D5] text-[10px] uppercase tracking-wide text-[#947F6D]">
                        <th className="pb-3 font-medium">Date</th>
                        <th className="pb-3 font-medium">Reading time</th>
                        <th className="pb-3 font-medium">Value</th>
                        <th className="pb-3 text-right font-medium">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredReadings.map((reading) => (
                        <tr
                          key={reading.id}
                          className="border-b border-[#F1EAE2] last:border-0"
                        >
                          <td className="py-4 text-xs text-[#79695D]">
                            {formatDate(reading.date)}
                          </td>

                          <td className="py-4 text-xs text-[#493023]">
                            {getSlotLabel(reading.slot)}
                          </td>

                          <td className="py-4">
                            <span className="font-serif text-base text-[#493023]">
                              {reading.value}
                            </span>

                            <span className="ml-1 text-[9px] text-[#947F6D]">
                              mg/dL
                            </span>
                          </td>

                          <td className="py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleEdit(reading)}
                                title="Edit reading"
                                aria-label="Edit reading"
                                className="rounded-lg border border-[#E6D8C9] p-2 text-[#79543D] transition hover:bg-[#F4ECE2]"
                              >
                                <Pencil size={15} />
                              </button>

                              <button
                                onClick={() => void handleDelete(reading)}
                                disabled={deletingId === reading.id}
                                title="Delete reading"
                                aria-label="Delete reading"
                                className="rounded-lg border border-[#E9D6D0] p-2 text-[#A15F50] transition hover:bg-[#FAEFEC] disabled:opacity-50"
                              >
                                {deletingId === reading.id ? (
                                  <RefreshCw
                                    size={15}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Trash2 size={15} />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {!isLoading && filteredReadings.length > 0 && (
                <p className="mt-4 text-right text-[10px] text-[#A18E7D]">
                  Showing {filteredReadings.length} reading(s)
                </p>
              )}
            </section>

            {/* FOOTER */}
            <footer className="pb-5 text-center text-[10px] text-[#A18E7D]">
              Sweety · Small steps. Meaningful progress.
            </footer>
          </div>
        </main>
      </div>

      {/* EDIT READING MODAL */}
      {editingReading && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#38251D]/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isUpdating) {
              setEditingReading(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-reading-title"
            className="w-full max-w-md rounded-2xl border border-[#E9DFD2] bg-[#FFFCF8] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#99765D]">
                  Manage your record
                </p>

                <h3
                  id="edit-reading-title"
                  className="mt-2 font-serif text-2xl text-[#493023]"
                >
                  Edit reading
                </h3>
              </div>

              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setEditingReading(null)}
                aria-label="Close edit form"
                className="rounded-lg p-2 text-[#79543D] hover:bg-[#F2E9DD] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4">
              {/* DATE */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#604735]">
                  Reading date
                </label>

                <input
                  type="date"
                  value={editForm.date}
                  max={today}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      date: e.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-lg border border-[#E5D6C7] bg-[#FBF7F2] px-3 py-3 text-xs text-[#493023] outline-none focus:border-[#87634B]"
                />
              </div>

              {/* SLOT */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#604735]">
                  Reading time
                </label>

                <select
                  value={editForm.slot}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      slot: e.target.value as ReadingSlot,
                    }))
                  }
                  className="w-full rounded-lg border border-[#E5D6C7] bg-[#FBF7F2] px-3 py-3 text-xs text-[#493023] outline-none focus:border-[#87634B]"
                >
                  {slots.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* VALUE */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#604735]">
                  Blood glucose value (mg/dL)
                </label>

                <input
                  type="number"
                  min="40"
                  max="600"
                  step="1"
                  value={editForm.value}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      value: e.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-lg border border-[#E5D6C7] bg-[#FBF7F2] px-3 py-3 text-xs text-[#493023] outline-none focus:border-[#87634B]"
                />
              </div>

              {editError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700"
                >
                  {editError}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => setEditingReading(null)}
                  className="flex-1 rounded-lg border border-[#E5D6C7] py-3 text-xs font-medium text-[#79543D] hover:bg-[#F4ECE2] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 rounded-lg bg-[#493023] py-3 text-xs font-medium text-white hover:bg-[#654632] disabled:opacity-60"
                >
                  {isUpdating ? "Updating..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReadingHistory;
