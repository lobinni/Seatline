"""Contract unit tests using an isolated host stub.

The real contract is executed directly; only the GenLayer host is replaced, so
the draft guards, the census rejections, the allocation rule and the replay
guard are all exercised without touching a network.
"""
import importlib.util
import json
import sys
import types
import unittest
from pathlib import Path

planner = "0x" + "1" * 40
delegate = "0x" + "2" * 40
stranger = "0x" + "3" * 40


class Rejection(Exception):
    pass


gl = types.SimpleNamespace(
    Contract=object,
    message_raw={"datetime": "2026-01-01T00:00:00+00:00"},
    vm=types.SimpleNamespace(UserError=Rejection),
    message=types.SimpleNamespace(sender_address=planner),
    public=types.SimpleNamespace(write=lambda f: f, view=lambda f: f),
    eq_principle=types.SimpleNamespace(strict_eq=lambda fn: fn()),
    nondet=types.SimpleNamespace(web=types.SimpleNamespace()),
)

sdk = types.ModuleType("genlayer")
sdk.gl, sdk.u256, sdk.TreeMap, sdk.Address = gl, int, dict, str
sdk.u32 = int

prior = sys.modules.get("genlayer")
sys.modules["genlayer"] = sdk
spec = importlib.util.spec_from_file_location(
    "main", Path(__file__).resolve().parents[1] / "contracts/main.py"
)
module = importlib.util.module_from_spec(spec)
try:
    spec.loader.exec_module(module)
finally:
    if prior is None:
        del sys.modules["genlayer"]
    else:
        sys.modules["genlayer"] = prior


def serve(body: bytes, status: int = 200):
    gl.nondet.web.get = lambda url: types.SimpleNamespace(status=status, body=body)


class DraftGuards(unittest.TestCase):
    def setUp(self):
        self.contract = module.Seatline()
        self.contract.plans = {}
        gl.message.sender_address = planner

    def test_opens_one_record_with_a_deterministic_id(self):
        self.contract.draft("KEN", "UGA", 2022, 11, delegate)
        self.assertEqual(self.contract.total(), 1)
        record = json.loads(self.contract.record(1))
        self.assertEqual(record["status"], "DRAFT")
        self.assertEqual(record["codes"], ["KEN", "UGA"])
        self.assertEqual(record["year"], 2022)
        self.assertEqual(record["seats"], 11)
        self.assertEqual(record["owner"], planner)
        self.assertEqual(record["delegate"], delegate)

    def test_unknown_id_reads_as_an_empty_string(self):
        self.assertEqual(self.contract.record(7), "")

    def test_planner_cannot_name_themselves_as_delegate(self):
        with self.assertRaisesRegex(Rejection, "INDEPENDENT_DELEGATE_REQUIRED"):
            self.contract.draft("KEN", "UGA", 2022, 11, planner)
        with self.assertRaisesRegex(Rejection, "INDEPENDENT_DELEGATE_REQUIRED"):
            self.contract.draft("KEN", "UGA", 2022, 11, "0x" + "0" * 40)

    def test_regions_must_be_distinct_and_supported(self):
        with self.assertRaisesRegex(Rejection, "INVALID_REGIONS"):
            self.contract.draft("KEN", "KEN", 2022, 11, delegate)
        with self.assertRaisesRegex(Rejection, "INVALID_REGIONS"):
            self.contract.draft("KEN", "XYZ", 2022, 11, delegate)

    def test_year_and_seat_bounds(self):
        with self.assertRaisesRegex(Rejection, "INVALID_RULE"):
            self.contract.draft("KEN", "UGA", 1999, 11, delegate)
        with self.assertRaisesRegex(Rejection, "INVALID_RULE"):
            self.contract.draft("KEN", "UGA", 2023, 11, delegate)
        with self.assertRaisesRegex(Rejection, "INVALID_RULE"):
            self.contract.draft("KEN", "UGA", 2022, 2, delegate)
        with self.assertRaisesRegex(Rejection, "INVALID_RULE"):
            self.contract.draft("KEN", "UGA", 2022, 52, delegate)


class Settlement(unittest.TestCase):
    def setUp(self):
        self.contract = module.Seatline()
        self.contract.plans = {}
        gl.message.sender_address = planner
        self.contract.draft("KEN", "UGA", 2022, 11, delegate)
        serve(b"header\nKenya,KEN,2022,54252461\nUganda,UGA,2022,47312719")
        gl.eq_principle.strict_eq = lambda fn: fn()

    def test_rlargest_remainder_split_is_ratified(self):
        gl.message.sender_address = delegate
        self.contract.ratify(1)
        record = json.loads(self.contract.record(1))
        self.assertEqual(record["populations"], [54252461, 47312719])
        self.assertEqual(record["allocation"], [6, 5])
        self.assertEqual(sum(record["allocation"]), 11)
        self.assertEqual(record["status"], "RATIFIED")

    def test_settled_record_cannot_be_touched_again(self):
        gl.message.sender_address = delegate
        self.contract.ratify(1)
        with self.assertRaisesRegex(Rejection, "PLAN_FINAL"):
            self.contract.ratify(1)

    def test_only_the_named_delegate_may_settle(self):
        gl.message.sender_address = stranger
        with self.assertRaisesRegex(Rejection, "DELEGATE_REQUIRED"):
            self.contract.ratify(1)
        gl.message.sender_address = planner
        with self.assertRaisesRegex(Rejection, "DELEGATE_REQUIRED"):
            self.contract.ratify(1)
        self.assertEqual(json.loads(self.contract.record(1))["status"], "DRAFT")

    def test_unknown_number_is_rejected(self):
        gl.message.sender_address = delegate
        with self.assertRaisesRegex(Rejection, "UNKNOWN_PLAN"):
            self.contract.ratify(9)

    def test_series_outage_leaves_the_record_retryable(self):
        gl.message.sender_address = delegate
        serve(b"header", status=503)
        with self.assertRaisesRegex(Rejection, "SERIES_UNAVAILABLE"):
            self.contract.ratify(1)
        self.assertEqual(json.loads(self.contract.record(1))["status"], "DRAFT")

    def test_missing_row_leaves_the_record_retryable(self):
        gl.message.sender_address = delegate
        serve(b"header\nKenya,KEN,2022,54252461")
        with self.assertRaisesRegex(Rejection, "INCOMPLETE_SERIES"):
            self.contract.ratify(1)
        self.assertEqual(json.loads(self.contract.record(1))["status"], "DRAFT")

    def test_non_positive_row_is_rejected(self):
        gl.message.sender_address = delegate
        serve(b"header\nKenya,KEN,2022,0\nUganda,UGA,2022,47312719")
        with self.assertRaisesRegex(Rejection, "INVALID_OBSERVATION"):
            self.contract.ratify(1)
        self.assertEqual(json.loads(self.contract.record(1))["status"], "DRAFT")

    def test_validator_disagreement_leaves_the_record_retryable(self):
        gl.message.sender_address = delegate

        def disagree(fn):
            raise Rejection("NO_CONSENSUS")

        gl.eq_principle.strict_eq = disagree
        with self.assertRaises(Rejection):
            self.contract.ratify(1)
        self.assertEqual(json.loads(self.contract.record(1))["status"], "DRAFT")


class Freeze(unittest.TestCase):
    def setUp(self):
        self.contract = module.Seatline()
        self.contract.plans = {}
        gl.message.sender_address = planner
        self.contract.draft("KEN", "IND", 2022, 5, delegate)
        serve(b"header\nKenya,KEN,2022,10\nIndia,IND,2022,1000000")
        gl.eq_principle.strict_eq = lambda fn: fn()

    def test_a_side_that_loses_every_seat_freezes_the_plan(self):
        gl.message.sender_address = delegate
        self.contract.ratify(1)
        record = json.loads(self.contract.record(1))
        self.assertEqual(record["allocation"], [0, 5])
        self.assertEqual(record["status"], "FROZEN")
        self.assertEqual(sum(record["allocation"]), 5)

    def test_equal_remainders_fall_to_the_greater_code(self):
        serve(b"header\nUganda,UGA,2022,50\nKenya,KEN,2022,50")
        gl.message.sender_address = planner
        self.contract.draft("UGA", "KEN", 2022, 7, delegate)
        gl.message.sender_address = delegate
        self.contract.ratify(2)
        record = json.loads(self.contract.record(2))
        self.assertEqual(record["allocation"], [4, 3])
        self.assertEqual(record["status"], "RATIFIED")


if __name__ == "__main__":
    unittest.main()
