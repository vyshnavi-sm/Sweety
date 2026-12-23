
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  HeartPulse,
  Heart,
  LayoutDashboard,
  Activity,
  Plus,
  CalendarDays,
  LogOut,
  TrendingUp,
  TrendingDown,
  Droplets,
  ArrowRight,
  RefreshCw,
//   ClipboardList,
  FileBarChart,
  History,
} from "lucide-react";
import Swal from "sweetalert2";
import api from "../services/api";

// =====================================
// TYPES
// =====================================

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

// =====================================
// READING SLOTS
// =====================================

const slots: {
  value: ReadingSlot;
  label: string;
}[] = [
  { value: "MORNING_FASTING", label: "Morning fasting" },
  { value: "AFTER_BREAKFAST", label: "After breakfast" },
  { value: "AFTER_LUNCH", label: "After lunch" },
  { value: "AFTER_DINNER", label: "After dinner" },
];

// =====================================
// DATE HELPERS
// =====================================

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

const formatDate = (date: string) => {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatLongDate = (date: string) => {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getSlotLabel = (slot: ReadingSlot) => {
  return slots.find((item) => item.value === slot)?.label || slot;
};

// =====================================
// API RESPONSE HELPER
// =====================================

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

// =====================================
// DASHBOARD COMPONENT
// =====================================

const Dashboard = () => {
  const navigate = useNavigate();

  const today = getToday();

  // =====================================
  // STATES
  // =====================================

  const [readings, setReadings] = useState<Reading[]>([]);

  const [selectedDate, setSelectedDate] = useState(today);

  const [selectedSlot, setSelectedSlot] =
    useState<ReadingSlot>("MORNING_FASTING");

  const [value, setValue] = useState("");

  const [isFetching, setIsFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // =====================================
  // FETCH READINGS
  // Only fetches and returns data.
  // =====================================

  const fetchReadings = useCallback(async (): Promise<Reading[]> => {
    const response = await api.get("/readings");

    return extractReadings(response.data);
  }, []);

  // =====================================
  // INITIAL DATA LOADING
  // =====================================

  useEffect(() => {
    let isActive = true;

    fetchReadings()
      .then((data) => {
        if (!isActive) return;

        setReadings(data);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!isActive) return;

        if (axios.isAxiosError(error)) {
          if (error.response?.status === 401) {
            localStorage.removeItem("token");
            navigate("/login", { replace: true });
            return;
          }

          setLoadError(
            error.response?.data?.message ||
              "Unable to load your readings. Please try again."
          );
        } else {
          setLoadError("Unable to load your readings.");
        }
      })
      .finally(() => {
        if (isActive) {
          setIsFetching(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [fetchReadings, navigate]);

  // =====================================
  // REFRESH READINGS
  // =====================================

  const refreshReadings = async () => {
    try {
      setIsFetching(true);
      setLoadError("");

      const data = await fetchReadings();

      setReadings(data);
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login", { replace: true });
          return;
        }

        setLoadError(
          error.response?.data?.message ||
            "Unable to load your readings. Please try again."
        );
      } else {
        setLoadError("Unable to load your readings.");
      }
    } finally {
      setIsFetching(false);
    }
  };

  // =====================================
  // DAILY READINGS
  // =====================================

  const dailyReadings = useMemo(() => {
    return readings
      .filter(
        (reading) =>
          getDateKey(reading.date) === selectedDate
      )
      .sort(
        (a, b) =>
          slots.findIndex((slot) => slot.value === a.slot) -
          slots.findIndex((slot) => slot.value === b.slot)
      );
  }, [readings, selectedDate]);

  // =====================================
  // RECENT READINGS
  // =====================================

  const recentReadings = useMemo(() => {
    return [...readings]
      .sort((a, b) => {
        const dateComparison = getDateKey(b.date).localeCompare(
          getDateKey(a.date)
        );

        if (dateComparison !== 0) {
          return dateComparison;
        }

        return (b.createdAt || "").localeCompare(
          a.createdAt || ""
        );
      })
      .slice(0, 5);
  }, [readings]);

  // =====================================
  // DAILY STATISTICS
  // =====================================

  const values = dailyReadings.map(
    (reading) => reading.value
  );

  const average =
    values.length > 0
      ? (
          values.reduce((sum, number) => sum + number, 0) /
          values.length
        ).toFixed(1)
      : "--";

  const highest =
    values.length > 0 ? Math.max(...values) : "--";

  const lowest =
    values.length > 0 ? Math.min(...values) : "--";

  const maxChartValue = Math.max(...values, 1);

  const usedSlots = dailyReadings.map(
    (reading) => reading.slot
  );

  const availableSlots = slots.filter(
    (slot) => !usedSlots.includes(slot.value)
  );

  // =====================================
  // ADD READING
  // =====================================

  const handleAddReading = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setFormError("");
    setSuccessMessage("");

    const glucoseValue = Number(value);

    if (!selectedDate || selectedDate > today) {
      setFormError("Future dates are not allowed.");
      return;
    }

    if (
      !Number.isInteger(glucoseValue) ||
      glucoseValue < 40 ||
      glucoseValue > 600
    ) {
      setFormError(
        "Enter a whole number between 40 and 600 mg/dL."
      );
      return;
    }

    if (dailyReadings.length >= 4) {
      setFormError(
        "You have already added all four readings for this day."
      );
      return;
    }

    if (usedSlots.includes(selectedSlot)) {
      setFormError(
        "A reading already exists for this time slot."
      );
      return;
    }

    try {
      setIsSaving(true);

      await api.post("/readings", {
        date: selectedDate,
        slot: selectedSlot,
        value: glucoseValue,
      });

      setValue("");

      setSuccessMessage(
        "Your glucose reading has been saved successfully."
      );

      await refreshReadings();
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setFormError(
          error.response?.data?.message ||
            "Unable to save the reading. Please try again."
        );
      } else {
        setFormError(
          "Something went wrong while saving the reading."
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  // =====================================
  // RETRY
  // =====================================

  const handleRetry = () => {
    void refreshReadings();
  };

  // =====================================
  // LOGOUT
  // =====================================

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

  // =====================================
  // USER INTERFACE
  // =====================================

  return (
    <div className="min-h-screen bg-[#F8F4ED] text-[#493023]">
      <div className="flex min-h-screen">

        {/* ================================= */}
        {/* SIDEBAR */}
        {/* ================================= */}

        <aside className="hidden w-[245px] shrink-0 flex-col bg-[#493023] px-6 py-7 text-[#FFF9F2] lg:flex">

          {/* LOGO */}
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#BDA58D]/50">
              <HeartPulse size={22} />
            </div>

            <div>
              <h1 className="font-serif text-2xl">
                Sweety
              </h1>

              <p className="text-[8px] uppercase tracking-[0.2em] text-[#D7C2AA]">
                Health companion
              </p>
            </div>
          </div>

          <p className="mb-4 text-[9px] font-medium uppercase tracking-[0.2em] text-[#C3AA91]">
            Workspace
          </p>

          {/* MAIN NAVIGATION: ONLY THREE OPTIONS */}
          <nav className="space-y-2">

            {/* OVERVIEW */}
            <Link
              to="/dashboard"
              className="flex items-center gap-3 rounded-lg bg-[#6A4C38] px-4 py-3 text-sm text-white"
            >
              <LayoutDashboard size={17} />
              Overview
            </Link>

            {/* REPORTS */}
            <Link
              to="/reports"
              className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-[#E0CDBB] transition hover:bg-[#5A3E2D]"
            >
              <FileBarChart size={17} />
              Reports
            </Link>

            {/* READING HISTORY */}
            <Link
              to="/history"
              className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-[#E0CDBB] transition hover:bg-[#5A3E2D]"
            >
              <History size={17} />
              Reading history
            </Link>

          </nav>

          {/* SIDEBAR QUOTE */}
          <div className="mt-auto rounded-xl border border-[#856B56]/60 bg-[#553A2A] p-4">
            <Heart size={18} className="mb-3 text-[#E8D5C0]" />

            <p className="font-serif text-base italic">
              Small steps. Meaningful progress.
            </p>

            <p className="mt-2 text-[10px] leading-5 text-[#D9C6B4]">
              Every reading is a step towards understanding your health.
            </p>
          </div>

          {/* LOGOUT */}
          <button
            onClick={handleLogout}
            className="mt-5 flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-[#E0CDBB] transition hover:bg-[#5A3E2D]"
          >
            <LogOut size={17} />
            Sign out
          </button>

        </aside>

        {/* ================================= */}
        {/* MAIN CONTENT */}
        {/* ================================= */}

        <main className="min-w-0 flex-1">

          {/* TOP NAVBAR */}
          <header className="sticky top-0 z-10 border-b border-[#E9DFD2] bg-[#FFFCF8]/95 px-5 py-4 backdrop-blur sm:px-8 lg:px-10">
            <div className="mx-auto flex max-w-[1500px] items-center justify-between">

              {/* MOBILE BRANDING */}
              <div className="flex items-center gap-2 lg:hidden">
                <div className="rounded-lg bg-[#493023] p-2 text-white">
                  <HeartPulse size={19} />
                </div>

                <span className="font-serif text-xl text-[#493023]">
                  Sweety
                </span>
              </div>

              <p className="hidden text-xs text-[#8E7A68] lg:block">
                Your personal health space
              </p>

              <div className="flex items-center gap-3">
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-semibold text-[#493023]">
                    Welcome back
                  </p>

                  <p className="text-[10px] text-[#947F6D]">
                    Take care of yourself today
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E9DACA] font-serif text-lg text-[#493023]">
                  S
                </div>

                <button
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg p-2 text-[#79543D] transition hover:bg-[#F1E8DE] lg:hidden"
                >
                  <LogOut size={18} />
                </button>
              </div>
            </div>
          </header>

          {/* DASHBOARD CONTENT */}
          <div className="mx-auto max-w-[1500px] space-y-7 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">

            {/* ================================= */}
            {/* PAGE INTRO */}
            {/* ================================= */}

            <section
              id="overview"
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            >
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#99765D]">
                  Your daily wellness
                </p>

                <h2 className="font-serif text-3xl text-[#493023] sm:text-4xl">
                  Good to see you!
                </h2>

                <p className="mt-2 text-sm text-[#89796C]">
                  Keep your readings organised, one day at a time.
                </p>
              </div>

              {/* DATE SELECTION */}
              <div className="flex items-center gap-2 rounded-xl border border-[#E6D8C9] bg-[#FFFCF8] px-4 py-3">
                <CalendarDays size={17} className="text-[#89674D]" />

                <input
                  type="date"
                  value={selectedDate}
                  max={today}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setFormError("");
                    setSuccessMessage("");
                  }}
                  className="min-w-0 bg-transparent text-xs text-[#493023] outline-none"
                  aria-label="Select reading date"
                />
              </div>
            </section>

            {/* LOADING ERROR */}
            {loadError && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span>{loadError}</span>

                <button
                  onClick={handleRetry}
                  className="flex items-center gap-2 font-semibold"
                >
                  <RefreshCw size={15} />
                  Retry
                </button>
              </div>
            )}

            {/* ================================= */}
            {/* STATISTICS CARDS */}
            {/* ================================= */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

              {/* TOTAL READINGS */}
              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5 shadow-[0_5px_18px_rgba(73,48,35,0.03)]">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#8B7A6C]">
                    Total readings
                  </p>

                  <div className="rounded-xl bg-[#F2E9DD] p-2 text-[#79543D]">
                    <Droplets size={18} />
                  </div>
                </div>

                <p className="mt-4 font-serif text-3xl text-[#493023]">
                  {isFetching ? "—" : dailyReadings.length}

                  <span className="ml-2 font-sans text-xs text-[#947F6D]">
                    / 4
                  </span>
                </p>

                <p className="mt-1 text-[10px] text-[#A18E7D]">
                  Readings recorded for this day
                </p>
              </div>

              {/* AVERAGE */}
              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5 shadow-[0_5px_18px_rgba(73,48,35,0.03)]">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#8B7A6C]">
                    Average glucose
                  </p>

                  <div className="rounded-xl bg-[#F2E9DD] p-2 text-[#79543D]">
                    <Activity size={18} />
                  </div>
                </div>

                <p className="mt-4 font-serif text-3xl text-[#493023]">
                  {isFetching ? "—" : average}
                </p>

                <p className="mt-1 text-[10px] text-[#A18E7D]">
                  mg/dL · Daily average
                </p>
              </div>

              {/* HIGHEST */}
              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5 shadow-[0_5px_18px_rgba(73,48,35,0.03)]">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#8B7A6C]">
                    Highest reading
                  </p>

                  <div className="rounded-xl bg-[#F2E9DD] p-2 text-[#79543D]">
                    <TrendingUp size={18} />
                  </div>
                </div>

                <p className="mt-4 font-serif text-3xl text-[#493023]">
                  {isFetching ? "—" : highest}
                </p>

                <p className="mt-1 text-[10px] text-[#A18E7D]">
                  mg/dL · Recorded maximum
                </p>
              </div>

              {/* LOWEST */}
              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5 shadow-[0_5px_18px_rgba(73,48,35,0.03)]">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#8B7A6C]">
                    Lowest reading
                  </p>

                  <div className="rounded-xl bg-[#F2E9DD] p-2 text-[#79543D]">
                    <TrendingDown size={18} />
                  </div>
                </div>

                <p className="mt-4 font-serif text-3xl text-[#493023]">
                  {isFetching ? "—" : lowest}
                </p>

                <p className="mt-1 text-[10px] text-[#A18E7D]">
                  mg/dL · Recorded minimum
                </p>
              </div>
            </section>

            {/* ================================= */}
            {/* CHART AND ADD READING */}
            {/* ================================= */}

            <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_0.9fr]">

              {/* DAILY CHART */}
              <div
                id="daily-readings"
                className="rounded-2xl border border-[#E9DFD2] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl text-[#493023]">
                      Daily glucose overview
                    </h3>

                    <p className="mt-1 text-xs text-[#948375]">
                      {formatLongDate(selectedDate)}
                    </p>
                  </div>

                  <span className="rounded-full bg-[#F4ECE2] px-3 py-1.5 text-[10px] text-[#79543D]">
                    mg/dL
                  </span>
                </div>

                {isFetching ? (
                  <div className="flex h-52 items-center justify-center text-sm text-[#A18E7D]">
                    Loading readings...
                  </div>
                ) : dailyReadings.length === 0 ? (
                  <div className="flex h-52 flex-col items-center justify-center text-center">
                    <div className="mb-3 rounded-full bg-[#F4ECE2] p-4 text-[#89664C]">
                      <Activity size={25} />
                    </div>

                    <p className="font-serif text-lg text-[#493023]">
                      No readings yet
                    </p>

                    <p className="mt-1 text-xs text-[#978577]">
                      Add your first reading to see your daily overview.
                    </p>
                  </div>
                ) : (
                  <div className="mt-8">
                    <div className="flex h-48 items-end justify-around gap-3 border-b border-[#E9DFD2] px-2">
                      {slots.map((slot) => {
                        const reading = dailyReadings.find(
                          (item) => item.slot === slot.value
                        );

                        const barHeight = reading
                          ? Math.max(
                              12,
                              (reading.value / maxChartValue) * 100
                            )
                          : 0;

                        return (
                          <div
                            key={slot.value}
                            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                          >
                            {reading ? (
                              <>
                                <span className="text-[11px] font-semibold text-[#5B3A29]">
                                  {reading.value}
                                </span>

                                <div className="flex h-[135px] w-full items-end justify-center">
                                  <div
                                    className="w-full max-w-[48px] rounded-t-lg bg-[#8B6B55] transition-all"
                                    style={{
                                      height: `${barHeight}%`,
                                    }}
                                    title={`${reading.value} mg/dL`}
                                  />
                                </div>
                              </>
                            ) : (
                              <div className="flex h-[135px] items-end justify-center">
                                <div className="h-2 w-full max-w-[48px] rounded-t-lg bg-[#EEE6DC]" />
                              </div>
                            )}

                            <span className="pb-2 text-center text-[9px] text-[#948375]">
                              {slot.label.split(" ")[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <p className="mt-4 text-center text-[10px] text-[#A18E7D]">
                      Your recorded values for the selected day.
                    </p>
                  </div>
                )}
              </div>

              {/* ADD READING FORM */}
              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#493023] p-2.5 text-white">
                    <Plus size={19} />
                  </div>

                  <div>
                    <h3 className="font-serif text-xl text-[#493023]">
                      Add a reading
                    </h3>

                    <p className="mt-1 text-[11px] text-[#948375]">
                      Record your blood glucose.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleAddReading}
                  className="mt-6 space-y-4"
                >
                  {/* DATE */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#604735]">
                      Reading date
                    </label>

                    <input
                      type="date"
                      value={selectedDate}
                      max={today}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setFormError("");
                        setSuccessMessage("");
                      }}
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
                      value={selectedSlot}
                      onChange={(e) =>
                        setSelectedSlot(e.target.value as ReadingSlot)
                      }
                      className="w-full rounded-lg border border-[#E5D6C7] bg-[#FBF7F2] px-3 py-3 text-xs text-[#493023] outline-none focus:border-[#87634B]"
                    >
                      {slots.map((slot) => (
                        <option
                          key={slot.value}
                          value={slot.value}
                          disabled={usedSlots.includes(slot.value)}
                        >
                          {slot.label}
                          {usedSlots.includes(slot.value) ? " (Added)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* GLUCOSE VALUE */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#604735]">
                      Blood glucose value (mg/dL)
                    </label>

                    <div className="flex items-center rounded-lg border border-[#E5D6C7] bg-[#FBF7F2] px-3 focus-within:border-[#87634B]">
                      <Droplets size={17} className="text-[#87634B]" />

                      <input
                        type="number"
                        min="40"
                        max="600"
                        step="1"
                        value={value}
                        onChange={(e) => {
                          setValue(e.target.value);
                          setFormError("");
                          setSuccessMessage("");
                        }}
                        placeholder="Enter glucose value"
                        required
                        className="w-full bg-transparent px-3 py-3 text-xs text-[#493023] outline-none placeholder:text-[10px] placeholder:text-[#A69585]"
                      />

                      <span className="text-[10px] text-[#927D6C]">
                        mg/dL
                      </span>
                    </div>
                  </div>

                  {/* DAILY LIMIT */}
                  {dailyReadings.length >= 4 && (
                    <p className="rounded-lg bg-[#F4ECE2] px-3 py-2 text-[11px] text-[#79543D]">
                      All four reading slots are filled for this date.
                    </p>
                  )}

                  {/* FORM ERROR */}
                  {formError && (
                    <p
                      role="alert"
                      className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700"
                    >
                      {formError}
                    </p>
                  )}

                  {/* SUCCESS */}
                  {successMessage && (
                    <p
                      role="status"
                      className="rounded-lg bg-[#F0F2E9] px-3 py-2 text-[11px] text-[#52613D]"
                    >
                      {successMessage}
                    </p>
                  )}

                  {/* SAVE */}
                  <button
                    type="submit"
                    disabled={
                      isSaving ||
                      isFetching ||
                      dailyReadings.length >= 4 ||
                      availableSlots.length === 0
                    }
                    className="flex h-[43px] w-full items-center justify-center gap-2 rounded-lg bg-[#493023] text-xs font-medium text-white transition hover:bg-[#654632] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSaving ? "Saving reading..." : "Save reading"}

                    {!isSaving && <ArrowRight size={15} />}
                  </button>

                  <p className="text-center text-[10px] leading-5 text-[#A18E7D]">
                    One reading per time slot, with a maximum of four per day.
                  </p>
                </form>
              </div>
            </section>

            {/* ================================= */}
            {/* DAILY READING SCHEDULE */}
            {/* ================================= */}

            <section className="rounded-2xl border border-[#E9DFD2] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl text-[#493023]">
                    Daily reading schedule
                  </h3>

                  <p className="mt-1 text-[11px] text-[#948375]">
                    {formatDate(selectedDate)}
                  </p>
                </div>

                <span className="rounded-full bg-[#F4ECE2] px-3 py-1.5 text-[10px] text-[#79543D]">
                  {dailyReadings.length} of 4
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {slots.map((slot) => {
                  const reading = dailyReadings.find(
                    (item) => item.slot === slot.value
                  );

                  return (
                    <div
                      key={slot.value}
                      className="rounded-xl border border-[#EAE0D5] bg-[#FFFCF8] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-medium text-[#755943]">
                          {slot.label}
                        </p>

                        <span
                          className={`h-2 w-2 rounded-full ${
                            reading
                              ? "bg-[#8B6B55]"
                              : "bg-[#D9CEC1]"
                          }`}
                        />
                      </div>

                      {reading ? (
                        <p className="mt-4 font-serif text-2xl text-[#493023]">
                          {reading.value}

                          <span className="ml-1 font-sans text-[10px] text-[#947F6D]">
                            mg/dL
                          </span>
                        </p>
                      ) : (
                        <p className="mt-4 font-serif text-lg text-[#B6A392]">
                          Not recorded
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ================================= */}
            {/* RECENT READINGS PREVIEW */}
            {/* ================================= */}

            <section
              id="recent-history"
              className="rounded-2xl border border-[#E9DFD2] bg-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl text-[#493023]">
                    Recent readings
                  </h3>

                  <p className="mt-1 text-[11px] text-[#948375]">
                    Your latest recorded values.
                  </p>
                </div>

                <Link
                  to="/history"
                  className="text-[11px] font-semibold text-[#79543D] underline underline-offset-4 hover:text-[#493023]"
                >
                  View all
                </Link>
              </div>

              {recentReadings.length === 0 ? (
                <div className="py-9 text-center">
                  <p className="font-serif text-lg text-[#493023]">
                    Your history starts here
                  </p>

                  <p className="mt-2 text-xs text-[#948375]">
                    Your saved readings will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[470px] text-left">
                    <thead>
                      <tr className="border-b border-[#EAE0D5] text-[10px] uppercase tracking-wide text-[#947F6D]">
                        <th className="pb-3 font-medium">
                          Date
                        </th>

                        <th className="pb-3 font-medium">
                          Reading time
                        </th>

                        <th className="pb-3 text-right font-medium">
                          Value
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentReadings.map((reading) => (
                        <tr
                          key={reading.id}
                          className="border-b border-[#F1EAE2] last:border-0"
                        >
                          <td className="py-4 text-xs text-[#79695D]">
                            {formatDate(getDateKey(reading.date))}
                          </td>

                          <td className="py-4 text-xs text-[#493023]">
                            {getSlotLabel(reading.slot)}
                          </td>

                          <td className="py-4 text-right">
                            <span className="font-serif text-base text-[#493023]">
                              {reading.value}
                            </span>

                            <span className="ml-1 text-[9px] text-[#947F6D]">
                              mg/dL
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* FOOTER */}
            <footer className="pb-5 pt-1 text-center text-[10px] text-[#A18E7D]">
              Sweety · Small steps. Meaningful progress.
            </footer>

          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
