import sys
import os
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from server.measurement.reference import ReferenceMeasurement

FIXTURES = "tests/fixtures"
GT_PATH = os.path.join(FIXTURES, "ground_truth.json")


def main():
    with open(GT_PATH, "r") as f:
        ground_truth = json.load(f)

    measurer = ReferenceMeasurement()

    results = []
    passed = 0
    failed = 0

    print(f"\n{'Filename':<20} {'Expected':<15} {'Measured':<15} {'Error %':<10} {'Status'}")
    print("-" * 80)

    for gt in ground_truth:
        path = os.path.join(FIXTURES, gt["filename"])
        result = measurer.measure(path)

        if "error" in result:
            print(f"{gt['filename']:<20} {'-':<15} {'ERROR':<15} {'-':<10} ❌ {result['error']}")
            failed += 1
            continue

        exp_w = gt["expected_width_cm"]
        exp_h = gt["expected_height_cm"]
        got_w = result["width_cm"]
        got_h = result["height_cm"]

        err_w = abs(got_w - exp_w) / exp_w * 100
        err_h = abs(got_h - exp_h) / exp_h * 100
        avg_err = (err_w + err_h) / 2

        status = "✅" if avg_err < 5 else "❌"
        if avg_err < 5:
            passed += 1
        else:
            failed += 1

        results.append({
            "file": gt["filename"],
            "exp_w": exp_w, "exp_h": exp_h,
            "got_w": got_w, "got_h": got_h,
            "err_w": err_w, "err_h": err_h,
            "avg_err": avg_err
        })

        # Print only failures + first 5 successes to keep output short
        if avg_err >= 5 or len(results) <= 5:
            print(f"{gt['filename']:<20} {exp_w}x{exp_h:<9} {got_w}x{got_h:<9} {avg_err:<10.2f} {status}")

    print("-" * 80)
    print(f"\n📊 RESULTS: {passed} passed, {failed} failed out of {len(ground_truth)}")
    if passed + failed > 0:
        print(f"✅ Accuracy: {passed / (passed + failed) * 100:.1f}%")

    # Summary stats on errors
    if results:
        avg_err_all = sum(r["avg_err"] for r in results) / len(results)
        max_err = max(r["avg_err"] for r in results)
        print(f"📉 Average error: {avg_err_all:.2f}%")
        print(f"📉 Max error: {max_err:.2f}%")
    # List all failures with details
    print("\n❌ FAILED IMAGES:")
    for r in results:
        if r["avg_err"] >= 5:
            print(f"  {r['file']}: expected {r['exp_w']}x{r['exp_h']}, "
                  f"got {r['got_w']}x{r['got_h']} (err: {r['avg_err']:.2f}%)")

if __name__ == "__main__":
    main()