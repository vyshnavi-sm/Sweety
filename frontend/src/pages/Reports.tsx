
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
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
  Activity,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ClipboardList,
} from "lucide-react";
import Swal from "sweetalert2";
import api from "../services/api";

// =====================================
// TYPES
// =====================================

type ReportMode = "daily" | "month-to-date" | "monthly";

interface ReportStats {
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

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

const formatDate = (date: string) => {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getPreviousMonthLabel = () => {
  const now = new Date();

  const previousMonth = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    1
  );

  return previousMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

// =====================================
// API RESPONSE HELPERS
// =====================================

const isObject = (
  value: unknown
): value is Record<string, unknown> => {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
};

const toNumberOrNull = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

const extractReport = (
  payload: unknown
): ReportStats | null => {
  if (!isObject(payload)) {
    return null;
  }

  const body = payload;

  const data = isObject(body.data) ? body.data : null;
  const report = isObject(body.report) ? body.report : null;

  const candidates: unknown[] = [
    body,
    data,
    report,
    isObject(body.statistics) ? body.statistics : null,
    data && isObject(data.statistics)
      ? data.statistics
      : null,
    report && isObject(report.statistics)
      ? report.statistics
      : null,
  ];

  for (const candidate of candidates) {
    if (!isObject(candidate)) {
      continue;
    }

    const highest = toNumberOrNull(candidate.highest);
    const lowest = toNumberOrNull(candidate.lowest);
    const average = toNumberOrNull(candidate.average);
    const count = toNumberOrNull(candidate.count);

    if (
      highest !== null ||
      lowest !== null ||
      average !== null ||
      count !== null
    ) {
      return {
        highest,
        lowest,
        average,
        count:
          count === null ? 0 : Math.max(0, count),
      };
    }
  }

  return null;
};

// =====================================
// REPORT COMPONENT
// =====================================

const Reports = () => {
  const navigate = useNavigate();

  // =====================================
  // STATES
  // =====================================

  const [mode, setMode] = useState<ReportMode>("daily");

  const [selectedDate, setSelectedDate] =
    useState(getToday());

  const [report, setReport] =
    useState<ReportStats | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState("");

  const [retryCount, setRetryCount] = useState(0);

  // =====================================
  // LOAD REPORT DATA
  // This function only fetches and returns data.
  // It does not update React state.
  // =====================================

  const loadReport = useCallback(async (): Promise<ReportStats> => {
    let response;

    if (mode === "daily") {
      response = await api.get("/reports/daily", {
        params: { date: selectedDate },
      });
    } else if (mode === "month-to-date") {
      response = await api.get("/reports/month-to-date", {
        params: { date: selectedDate },
      });
    } else {
      response = await api.get("/reports/monthly");
    }

    const result = extractReport(response.data);

    if (!result) {
      throw new Error(
        "The server returned an unexpected report format."
      );
    }

    return result;
  }, [mode, selectedDate]);

  // =====================================
  // FETCH REPORT
  // State updates happen only after the
  // asynchronous request completes.
  // =====================================

  useEffect(() => {
    let isActive = true;

    loadReport()
      .then((result) => {
        if (!isActive) return;

        setReport(result);
        setError("");
      })
      .catch((err: unknown) => {
        if (!isActive) return;

        setReport(null);

        if (axios.isAxiosError(err)) {
          if (err.response?.status === 401) {
            localStorage.removeItem("token");
            navigate("/login", { replace: true });
            return;
          }

          setError(
            err.response?.data?.message ||
              "Unable to load the report. Please try again."
          );
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Unable to load the report.");
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [loadReport, navigate, retryCount]);

  // =====================================
  // REPORT PERIOD LABEL
  // =====================================

  const periodLabel = useMemo(() => {
    if (mode === "daily") {
      return formatDate(selectedDate);
    }

    if (mode === "month-to-date") {
      const date = new Date(`${selectedDate}T00:00:00`);

      const monthStart = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        "01",
      ].join("-");

      return `${formatDate(monthStart)} – ${formatDate(selectedDate)}`;
    }

    return getPreviousMonthLabel();
  }, [mode, selectedDate]);

  // =====================================
  // CHANGE REPORT MODE
  // =====================================

  const handleModeChange = (nextMode: ReportMode) => {
    if (nextMode === mode) return;

    setIsLoading(true);
    setError("");
    setReport(null);
    setMode(nextMode);
  };

  // =====================================
  // CHANGE DATE
  // =====================================

  const handleDateChange = (date: string) => {
    if (!date) return;

    setIsLoading(true);
    setError("");
    setReport(null);
    setSelectedDate(date);
  };

  // =====================================
  // RETRY
  // =====================================

  const handleRetry = () => {
    setIsLoading(true);
    setError("");
    setRetryCount((previous) => previous + 1);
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
  // REPORT STATISTICS
  // =====================================

  const statCards = [
    {
      label: "Highest reading",
      value: report?.highest,
      icon: TrendingUp,
      description: "Highest recorded value",
    },
    {
      label: "Lowest reading",
      value: report?.lowest,
      icon: TrendingDown,
      description: "Lowest recorded value",
    },
    {
      label: "Average glucose",
      value: report?.average,
      icon: Activity,
      description: "Average for this period",
    },
    {
      label: "Total readings",
      value: report?.count,
      icon: ClipboardList,
      description: "Readings included in report",
    },
  ];

  // =====================================
  // REPORT TABS
  // =====================================

  const tabs: {
    value: ReportMode;
    label: string;
  }[] = [
    { value: "daily", label: "Daily report" },
    { value: "month-to-date", label: "Month to date" },
    { value: "monthly", label: "Monthly report" },
  ];

  // =====================================
  // USER INTERFACE
  // =====================================

  return (
    <div className="min-h-screen bg-[#F8F4ED] text-[#493023]">

      <div className="flex min-h-screen">

        {/* ================================= */}
        {/* SIDEBAR */}
        {/* Same navigation as Dashboard */}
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

          {/* MAIN NAVIGATION */}
          <nav className="space-y-2">

            {/* OVERVIEW */}
            <Link
              to="/dashboard"
              className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-[#E0CDBB] transition hover:bg-[#5A3E2D]"
            >
              <LayoutDashboard size={17} />
              Overview
            </Link>

            {/* REPORTS - ACTIVE */}
            <Link
              to="/reports"
              className="flex items-center gap-3 rounded-lg bg-[#6A4C38] px-4 py-3 text-sm text-white"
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
              Understand your readings, one day at a time.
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

          {/* TOP BAR */}
          <header className="sticky top-0 z-10 border-b border-[#E9DFD2] bg-[#FFFCF8]/95 px-5 py-4 backdrop-blur sm:px-8 lg:px-10">

            <div className="mx-auto flex max-w-[1400px] items-center justify-between">

              {/* MOBILE BRANDING */}
              <div className="flex items-center gap-2 lg:hidden">
                <div className="rounded-lg bg-[#493023] p-2 text-white">
                  <HeartPulse size={19} />
                </div>

                <span className="font-serif text-xl">
                  Sweety
                </span>
              </div>

              <p className="hidden text-xs text-[#8E7A68] lg:block">
                Your personal health space
              </p>

              <div className="flex items-center gap-3">

                <div className="hidden text-right sm:block">
                  <p className="text-xs font-semibold">
                    Your health reports
                  </p>

                  <p className="text-[10px] text-[#947F6D]">
                    A clearer view of your readings
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E9DACA] font-serif text-lg">
                  S
                </div>

                <button
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="rounded-lg p-2 text-[#79543D] transition hover:bg-[#F1E8DE] lg:hidden"
                >
                  <LogOut size={18} />
                </button>

              </div>
            </div>
          </header>

          {/* REPORT CONTENT */}
          <div className="mx-auto max-w-[1400px] space-y-7 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">

            {/* ================================= */}
            {/* PAGE INTRO */}
            {/* ================================= */}

            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#99765D]">
                Your health, in perspective
              </p>

              <h2 className="font-serif text-3xl text-[#493023] sm:text-4xl">
                Glucose reports
              </h2>

              <p className="mt-2 text-sm text-[#89796C]">
                Review your recorded readings and understand the numbers over time.
              </p>
            </section>

            {/* ================================= */}
            {/* REPORT TABS */}
            {/* ================================= */}

            <section className="flex flex-wrap gap-2">

              {tabs.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => handleModeChange(tab.value)}
                  className={`rounded-lg px-4 py-2.5 text-xs font-medium transition ${
                    mode === tab.value
                      ? "bg-[#493023] text-white shadow-sm"
                      : "border border-[#E5D6C7] bg-white text-[#79543D] hover:bg-[#F4ECE2]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}

            </section>

            {/* ================================= */}
            {/* REPORTING PERIOD */}
            {/* ================================= */}

            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E9DFD2] bg-white p-5 sm:flex-row sm:items-center sm:p-6">

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#99765D]">
                  Selected reporting period
                </p>

                <h3 className="mt-2 font-serif text-xl text-[#493023]">
                  {mode === "daily"
                    ? "Daily overview"
                    : mode === "month-to-date"
                      ? "Month-to-date overview"
                      : "Previous month overview"}
                </h3>

                <p className="mt-1 text-xs text-[#8E7A68]">
                  {periodLabel}
                </p>
              </div>

              {mode !== "monthly" && (
                <div className="flex items-center gap-2 rounded-lg border border-[#E5D6C7] bg-[#FBF7F2] px-3 py-2.5">
                  <CalendarDays size={17} className="text-[#87634B]" />

                  <input
                    type="date"
                    value={selectedDate}
                    max={getToday()}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="bg-transparent text-xs text-[#493023] outline-none"
                    aria-label="Select report date"
                  />
                </div>
              )}

            </section>

            {/* ================================= */}
            {/* ERROR MESSAGE */}
            {/* ================================= */}

            {error && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">

                <span>{error}</span>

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

              {statCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-[#E9DFD2] bg-white p-5 shadow-[0_5px_18px_rgba(73,48,35,0.03)]"
                  >
                    <div className="flex items-center justify-between">

                      <p className="text-xs text-[#8B7A6C]">
                        {card.label}
                      </p>

                      <div className="rounded-xl bg-[#F2E9DD] p-2 text-[#79543D]">
                        <Icon size={18} />
                      </div>
                    </div>

                    <p className="mt-4 font-serif text-3xl text-[#493023]">
                      {isLoading
                        ? "—"
                        : card.value === null ||
                            card.value === undefined
                          ? "--"
                          : card.value}
                    </p>

                    <p className="mt-1 text-[10px] text-[#A18E7D]">
                      {card.label === "Total readings"
                        ? "Records in this period"
                        : `mg/dL · ${card.description}`}
                    </p>
                  </div>
                );
              })}

            </section>

            {/* ================================= */}
            {/* REPORT DETAILS */}
            {/* ================================= */}

            <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_0.8fr]">

              {/* REPORT SUMMARY */}
              <div className="rounded-2xl border border-[#E9DFD2] bg-white p-5 sm:p-6">

                <h3 className="font-serif text-xl text-[#493023]">
                  Report summary
                </h3>

                <p className="mt-1 text-[11px] text-[#948375]">
                  Statistical summary for the selected period.
                </p>

                {isLoading ? (
                  <div className="flex h-48 items-center justify-center text-sm text-[#A18E7D]">
                    Loading report...
                  </div>
                ) : report && report.count > 0 ? (

                  <div className="mt-6 space-y-5">

                    {[
                      {
                        label: "Highest recorded value",
                        value: report.highest,
                        icon: TrendingUp,
                      },
                      {
                        label: "Lowest recorded value",
                        value: report.lowest,
                        icon: TrendingDown,
                      },
                      {
                        label: "Average recorded value",
                        value: report.average,
                        icon: Activity,
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.label}
                          className="flex items-center justify-between gap-3 border-b border-[#F0E8DF] pb-4 last:border-0 last:pb-0"
                        >

                          <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-[#F4ECE2] p-2 text-[#79543D]">
                              <Icon size={17} />
                            </div>

                            <p className="text-xs text-[#705744]">
                              {item.label}
                            </p>
                          </div>

                          <p className="font-serif text-xl text-[#493023]">
                            {item.value ?? "--"}

                            <span className="ml-1 text-[10px] font-sans text-[#947F6D]">
                              mg/dL
                            </span>
                          </p>

                        </div>
                      );
                    })}

                  </div>

                ) : (

                  <div className="flex min-h-[200px] flex-col items-center justify-center text-center">

                    <div className="mb-3 rounded-full bg-[#F4ECE2] p-4 text-[#89664C]">
                      <FileBarChart size={25} />
                    </div>

                    <h4 className="font-serif text-lg text-[#493023]">
                      No readings found
                    </h4>

                    <p className="mt-2 max-w-sm text-xs leading-5 text-[#948375]">
                      There are no recorded readings in this reporting period.
                      Add readings from your dashboard to see your report.
                    </p>

                    <button
                      onClick={() => navigate("/dashboard")}
                      className="mt-4 rounded-lg bg-[#493023] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#654632]"
                    >
                      Go to dashboard
                    </button>

                  </div>
                )}

              </div>

              {/* REPORT INFORMATION */}
              <div className="rounded-2xl border border-[#E9DFD2] bg-[#F2E9DD] p-5 sm:p-6">

                <div className="flex items-center gap-3">

                  <div className="rounded-xl bg-[#493023] p-3 text-white">
                    <FileBarChart size={20} />
                  </div>

                  <div>
                    <h3 className="font-serif text-xl text-[#493023]">
                      About this report
                    </h3>

                    <p className="mt-1 text-[10px] text-[#896F59]">
                      Sweety glucose summary
                    </p>
                  </div>

                </div>

                <div className="mt-6 space-y-4 text-xs leading-6 text-[#725943]">

                  <p>
                    <strong className="text-[#493023]">
                      Daily report:
                    </strong>{" "}
                    Summarises readings recorded on the selected date.
                  </p>

                  <p>
                    <strong className="text-[#493023]">
                      Month to date:
                    </strong>{" "}
                    Summarises readings from the first day of the selected
                    month through the selected date.
                  </p>

                  <p>
                    <strong className="text-[#493023]">
                      Monthly report:
                    </strong>{" "}
                    Summarises all readings from the previous calendar month.
                  </p>

                </div>

                <div className="mt-6 rounded-xl border border-[#DCCBB9] bg-[#FFFCF8]/70 p-4">

                  <p className="font-serif text-base italic text-[#604735]">
                    Every reading helps you understand your records better.
                  </p>

                  <p className="mt-2 text-[10px] leading-5 text-[#8B7867]">
                    These reports summarise your recorded values. They are
                    not a medical diagnosis.
                  </p>

                </div>
              </div>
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

export default Reports;
