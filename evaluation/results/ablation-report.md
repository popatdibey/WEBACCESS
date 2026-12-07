# WebAccess Ablation Study Summary

Generated: 2026-12-07T07:31:10.844Z (mode: deterministic_benchmark)

| Pipeline Arm | Total | Recommended | Fixed | Not Fixed | Regression | Precision | False Rec Rate | ECE |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| baseline_unverified | 18 | 13 | 8 | 3 | 2 | 0.6154 | 0.3846 | 0.3044 |
| webaccess_verified_only | 18 | 10 | 10 | 0 | 0 | 1 | 0 | 0.2389 |
| webaccess_full | 18 | 10 | 10 | 0 | 0 | 1 | 0 | 0.1778 |
