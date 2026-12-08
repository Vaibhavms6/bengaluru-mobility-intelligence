import React, { useState, useEffect } from 'react';
import {
  Coins,
  IndianRupee,
  Fuel,
  Clock,
  TrendingDown,
  ShieldCheck,
  Sparkles,
  Info,
  Sliders,
  RefreshCw
} from 'lucide-react';
import { apiClient } from '../api/client';
import { CostAnalysisResponse } from '../types';

export const CostAnalysisPage: React.FC = () => {
  const [dailyCommuters, setDailyCommuters] = useState<number>(500000);
  const [fuelPrice, setFuelPrice] = useState<number>(103.0);
  const [timeValue, setTimeValue] = useState<number>(180.0);
  const [modalShift, setModalShift] = useState<number>(0.15); // 15% shift

  const [costData, setCostData] = useState<CostAnalysisResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const calculateCosts = async () => {
    try {
      setLoading(true);
      const res = await apiClient.postCostAnalysis({
        daily_commuters: dailyCommuters,
        fuel_price_inr: fuelPrice,
        time_value_inr_hr: timeValue,
        modal_shift_target_pct: modalShift,
      });
      setCostData(res);
    } catch (err) {
      console.error('Cost calculation error', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculateCosts();
  }, [dailyCommuters, fuelPrice, timeValue, modalShift]);

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <h2 className="text-2xl font-bold text-white tracking-tight">Mobility Cost & Fuel Wastage Analysis</h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            Economic Impact Model
          </span>
        </div>
        <p className="text-slate-400 text-sm mt-1">
          Estimate commuter fuel expenditure, lost productive hours, and economic toll caused by chronic corridor delays using transparent transport economics formulations.
        </p>
      </div>

      {/* Interactive Parameter Controls & Formulation Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Parameter Sliders (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase text-slate-400 tracking-wider">
            <Sliders className="h-4 w-4 text-blue-400" />
            <span>Configurable Scenario Parameters</span>
          </div>

          <div className="space-y-4">
            {/* Commuters Slider */}
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                <span>Daily Motorized Commuters (Corridors)</span>
                <span className="text-blue-400 font-bold">{dailyCommuters.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="100000"
                max="1000000"
                step="50000"
                value={dailyCommuters}
                onChange={(e) => setDailyCommuters(parseInt(e.target.value))}
                className="w-full accent-blue-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>100K</span>
                <span>500K (Calibrated Default)</span>
                <span>1 Million</span>
              </div>
            </div>

            {/* Fuel Price */}
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                <span>Fuel Price (Bengaluru Petrol / Diesel Avg)</span>
                <span className="text-amber-400 font-bold">₹{fuelPrice.toFixed(2)} / Liter</span>
              </div>
              <input
                type="range"
                min="80"
                max="140"
                step="1"
                value={fuelPrice}
                onChange={(e) => setFuelPrice(parseFloat(e.target.value))}
                className="w-full accent-amber-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>₹80/L</span>
                <span>₹103/L (Current Benchmark)</span>
                <span>₹140/L</span>
              </div>
            </div>

            {/* Commuter Time Value */}
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                <span>Commuter Value of Time (Opportunity Cost)</span>
                <span className="text-purple-400 font-bold">₹{timeValue.toFixed(0)} / hour</span>
              </div>
              <input
                type="range"
                min="100"
                max="500"
                step="20"
                value={timeValue}
                onChange={(e) => setTimeValue(parseFloat(e.target.value))}
                className="w-full accent-purple-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>₹100/hr</span>
                <span>₹180/hr (Tech/Service Avg)</span>
                <span>₹500/hr</span>
              </div>
            </div>

            {/* Modal Shift Target Slider */}
            <div className="pt-2 border-t border-slate-800">
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                <span>Simulated Transit Shift to Metro/BMTC</span>
                <span className="text-emerald-400 font-bold">{(modalShift * 100).toFixed(0)}% Shift</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.40"
                step="0.05"
                value={modalShift}
                onChange={(e) => setModalShift(parseFloat(e.target.value))}
                className="w-full accent-emerald-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>5%</span>
                <span>15% (Phase 2 Target)</span>
                <span>40%</span>
              </div>
            </div>
          </div>

          {/* Transparent Mathematical Formulation */}
          <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/60 text-xs space-y-2 text-slate-300">
            <span className="font-semibold text-white block">Formulation Transparency:</span>
            <div className="font-mono text-[11px] text-blue-300 space-y-1">
              <div>Delay = Actual Travel Time - Free-Flow Time</div>
              <div>Excess Fuel = (Delay / 60) × Idling Fleet Rate</div>
              <div>Fuel Cost = Excess Fuel × Fuel Price (₹/L)</div>
              <div>Opportunity Cost = (Delay / 60) × Hourly Wage</div>
            </div>
            <p className="text-[11px] text-slate-400 pt-1">
              Assumes calibrated fleet mix: 55% Two-wheelers (0.20 L/hr idling), 35% Cars (0.80 L/hr), 10% BMTC buses (2.40 L/hr shared across 40 pax).
            </p>
          </div>
        </div>

        {/* Right: Calculated Toll & What-If Scenario (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {costData ? (
            <>
              {/* Primary Cost Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Monthly Fuel Wastage */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span className="font-medium uppercase tracking-wider">Monthly Fuel Wastage</span>
                    <Fuel className="h-4 w-4 text-amber-400" />
                  </div>
                  <div className="text-2xl font-bold text-amber-400">
                    ₹{costData.monthly_fuel_cost_crores_inr} <span className="text-sm font-medium text-slate-400">Crores</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Wasting <strong className="text-white">{costData.daily_fuel_liters_wasted.toLocaleString()}</strong> liters of petrol/diesel every single day in corridor gridlock.
                  </div>
                </div>

                {/* Monthly Time Loss */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span className="font-medium uppercase tracking-wider">Monthly Opportunity Loss</span>
                    <Clock className="h-4 w-4 text-purple-400" />
                  </div>
                  <div className="text-2xl font-bold text-purple-400">
                    ₹{costData.monthly_time_loss_crores_inr} <span className="text-sm font-medium text-slate-400">Crores</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Equivalent to <strong className="text-white">{costData.daily_hours_lost.toLocaleString()}</strong> lost productive commuter hours every single day.
                  </div>
                </div>

                {/* Total Monthly Toll */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span className="font-medium uppercase tracking-wider">Total Monthly Economic Toll</span>
                    <IndianRupee className="h-4 w-4 text-red-400" />
                  </div>
                  <div className="text-3xl font-bold text-red-400">
                    ₹{costData.monthly_total_cost_crores_inr} <span className="text-sm font-medium text-slate-400">Crores / mo</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Combined fuel burned and lost working time across studied arterial corridors.
                  </div>
                </div>

                {/* Annualized Projection */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span className="font-medium uppercase tracking-wider">Annualized Citywide Toll</span>
                    <Coins className="h-4 w-4 text-blue-400" />
                  </div>
                  <div className="text-3xl font-bold text-blue-400">
                    ₹{costData.annual_total_cost_crores_inr} <span className="text-sm font-medium text-slate-400">Crores / yr</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Cumulative annualized drag on Bengaluru's urban GDP along key arterials.
                  </div>
                </div>
              </div>

              {/* Transit Modal Shift "What-If" Policy Simulation Card */}
              <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 border border-indigo-700/40 rounded-2xl p-6 shadow-md space-y-4">
                <div className="flex items-center justify-between border-b border-indigo-800/40 pb-3">
                  <div className="flex items-center space-x-2.5">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base">
                        What-If Policy Simulation: {costData.scenario_transit_shift.target_shift_pct} Shift to Namma Metro & BMTC
                      </h3>
                      <p className="text-xs text-slate-400">
                        Modeling the economic relief of shifting private vehicles to public transit
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    -{costData.scenario_transit_shift.estimated_delay_reduction_pct}% Delay Relief
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
                    <span className="text-slate-400 text-xs block">Monthly Fuel Saved</span>
                    <div className="text-xl font-bold text-emerald-400 mt-1">
                      ₹{costData.scenario_transit_shift.monthly_fuel_savings_crores_inr} Cr
                    </div>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">Direct commuter savings</span>
                  </div>

                  <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
                    <span className="text-slate-400 text-xs block">Productive Time Recovered</span>
                    <div className="text-xl font-bold text-blue-400 mt-1">
                      ₹{costData.scenario_transit_shift.monthly_time_savings_crores_inr} Cr
                    </div>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">Recovered economic output</span>
                  </div>

                  <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
                    <span className="text-slate-400 text-xs block">Annual Citywide Savings</span>
                    <div className="text-xl font-bold text-white mt-1">
                      ₹{costData.scenario_transit_shift.annual_savings_crores_inr} Cr
                    </div>
                    <span className="text-[10px] text-emerald-400 mt-0.5 block font-semibold">
                      Potential Capital for Metro Ext.
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed pt-2">
                  <strong className="text-slate-300">Transportation Economics Insight:</strong> Urban traffic congestion follows non-linear volume-delay curves (Bureau of Public Roads formulation). A modest 15% reduction in peak bottleneck demand yields a disproportionate ~31.5% reduction in gridlock queue dissipation time.
                </p>
              </div>

              {/* Scientific Boundary Notice */}
              <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl text-[11px] text-slate-400 flex items-start space-x-2">
                <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Scientific Methodology Note:</strong> Calculations are calibrated commuter impact scenarios based on observed delays across 12 strategic arterial segments in Bengaluru. While mathematically rigorous, figures serve as analytical policy estimates and should not be cited as an official state census audit.
                </span>
              </div>
            </>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <RefreshCw className="h-6 w-6 text-blue-500 animate-spin mx-auto mb-2" />
              <span>Calculating mobility cost dynamics...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
