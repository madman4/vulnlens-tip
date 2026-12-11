from secops_soar.adapters.im.base import IMAdapter, IMPlatform
from secops_soar.adapters.im.dingtalk import DingTalkAdapter
from secops_soar.adapters.im.feishu import FeishuAdapter
from secops_soar.adapters.im.wecom import WeComAdapter


class AdapterRegistry:
    def __init__(self) -> None:
        self._adapters: dict[IMPlatform, IMAdapter] = {
            IMPlatform.DINGTALK: DingTalkAdapter(),
            IMPlatform.FEISHU: FeishuAdapter(),
            IMPlatform.WECOM: WeComAdapter(),
        }

    def get(self, platform: IMPlatform) -> IMAdapter:
        return self._adapters[platform]

    def all(self) -> list[IMAdapter]:
        return list(self._adapters.values())


adapter_registry = AdapterRegistry()
