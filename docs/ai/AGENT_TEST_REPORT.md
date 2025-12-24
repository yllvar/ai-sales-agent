# AI Agent Test Report

**Generated:** 2025-12-16T17:09:20.400Z
**API Key Present:** ✅ Yes

## Summary

| Metric | Value |
|--------|-------|
| Total Tests | 7 |
| Passed | 7 |
| Failed | 0 |
| Success Rate | 100.0% |

## Detailed Results

### BI_ANALYTICS

**Tools Available:** getSalesSummary, getTopSellingItems

| Prompt | Status | Duration | Notes |
|--------|--------|----------|-------|
| What were the total sales yesterday?... | ✅ Pass | 5270ms | ```tool_code from datetime import date, timedelta ... |
| Show me the top 5 selling items this wee... | ✅ Pass | 7275ms | ```tool_code from datetime import date, timedelta ... |

### INVENTORY_FORECAST

**Tools Available:** predictDemand, getReorderSuggestions, analyzeInventoryHealth, getStockLevel, getWeatherForecast, getSalesSummary

| Prompt | Status | Duration | Notes |
|--------|--------|----------|-------|
| Which items are likely to run out soon?... | ✅ Pass | 2944ms | ```tool_code <tool_code> from datetime import date... |
| Analyze the inventory health of my store... | ✅ Pass | 1425ms | Okay, let's analyze the inventory health for Test ... |

### SOP_GENERATOR

**Tools Available:** getSOPTemplates, getSOPTemplate, generateCustomSOP, formatSOPForDisplay, getSOPCategories, searchSOPs, getStaffList

| Prompt | Status | Duration | Notes |
|--------|--------|----------|-------|
| Show me the available SOP templates.... | ✅ Pass | 849ms | ```tool_code getSOPTemplates() ```... |
| Generate a closing checklist for a cafe.... | ✅ Pass | 3207ms | ```tool_code getSOPTemplate(templateName='Daily Cl... |

### VOICE_ORDERING

**Tools Available:** checkStock, placeOrder, getMenu

| Prompt | Status | Duration | Notes |
|--------|--------|----------|-------|
| What's on the menu today?... | ✅ Pass | 1164ms | Today's menu includes:  *   **Drinks**: Coffee, Te... |

## Configuration Analysis

| Agent | Model | Tool Count |
|-------|-------|------------|
| BI_ANALYTICS | pro | 2 |
| INVENTORY_FORECAST | pro | 6 |
| SOP_GENERATOR | flash | 7 |
| VOICE_ORDERING | flash | 3 |

## Recommendations

All tests passed. The AI agents are functioning correctly.
