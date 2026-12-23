# Publish this file with the GenLayer toolchain; the toolchain records the SDK
# revision it used as the dependency header on the first successful publish.
import json

from genlayer import *


class Skeleton(gl.Contract):
    """Minimal lifecycle: an incrementing id, an immutable JSON view, two parties."""

    count: u256
    plans: TreeMap[u256, str]

    def __init__(self):
        self.count = u256(0)

    @gl.public.write
    def open(self, delegate: str):
        owner = str(gl.message.sender_address).lower()
        delegate = str(Address(delegate)).lower()
        if delegate == owner or delegate == "0x" + "0" * 40:
            raise gl.vm.UserError("INDEPENDENT_DELEGATE_REQUIRED")

        self.count = u256(self.count + 1)
        self.plans[self.count] = json.dumps(
            {"owner": owner, "delegate": delegate, "status": "DRAFT"}
        )

    @gl.public.write
    def close(self, number: u256):
        if number not in self.plans:
            raise gl.vm.UserError("UNKNOWN_PLAN")
        plan = json.loads(self.plans[number])
        if plan["status"] != "DRAFT":
            raise gl.vm.UserError("PLAN_FINAL")
        if plan["delegate"] != str(gl.message.sender_address).lower():
            raise gl.vm.UserError("DELEGATE_REQUIRED")

        plan["status"] = "RATIFIED"
        self.plans[number] = json.dumps(plan)

    @gl.public.view
    def record(self, number: u256) -> str:
        return self.plans.get(number, "")

    @gl.public.view
    def total(self) -> u256:
        return self.count
