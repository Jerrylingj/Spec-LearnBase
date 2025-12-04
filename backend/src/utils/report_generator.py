"""AI 报告生成器"""
from typing import Optional

from loguru import logger
from openai import AsyncOpenAI

from ..config import settings


class ReportGenerator:
    """使用 LLM 生成学习报告"""

    def __init__(self):
        self._client = AsyncOpenAI(
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url,
        )
        self._model = settings.llm_model

    async def generate(
        self,
        space_id: str,
        messages: list[dict],
        progress_summary: Optional[str] = None,
        space_name: str = "知识空间",
    ) -> str:
        """
        生成学习报告
        
        Args:
            space_id: 知识空间 ID
            messages: 聊天消息列表
            progress_summary: 可选的进度摘要（用于增量分析）
            space_name: 知识空间名称
            
        Returns:
            Markdown 格式的报告内容
        """
        logger.info(f"开始生成报告: space={space_id}, messages={len(messages)}")

        # 构建系统提示
        system_prompt = self._build_system_prompt()

        # 构建用户提示
        user_prompt = self._build_user_prompt(
            space_name=space_name,
            messages=messages,
            progress_summary=progress_summary,
        )

        try:
            response = await self._client.chat.completions.create(
                model=self._model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.7,
                max_tokens=4000,
            )

            content = response.choices[0].message.content
            logger.info(f"报告生成成功: space={space_id}")
            return content or "报告生成失败"

        except Exception as e:
            logger.error(f"AI 报告生成失败: {e}")
            raise RuntimeError(f"AI 报告生成失败: {e}")

    def _build_system_prompt(self) -> str:
        """构建系统提示"""
        return """你是一个学习分析助手，负责分析用户的学习记录并生成学习报告。

你需要分析以下内容：
1. **学习概览**：概括用户学习了哪些内容，学习投入情况
2. **主题分布**：识别用户学习涉及的主题及其占比
3. **知识盲点**：识别用户反复提问或理解困难的主题
4. **学习建议**：基于分析结果给出具体可行的学习建议

输出格式要求：
- 使用 Markdown 格式
- 必须包含以下章节：学习概览、主题分布、知识盲点、学习建议
- 每个章节使用二级标题（##）
- 保持客观、具体、可操作
- 知识盲点需说明识别依据
- 建议需与用户实际学习内容相关
- 使用中文输出"""

    def _build_user_prompt(
        self,
        space_name: str,
        messages: list[dict],
        progress_summary: Optional[str] = None,
    ) -> str:
        """构建用户提示"""
        # 格式化消息
        formatted_messages = self._format_messages(messages)

        prompt_parts = [f"# 知识空间：{space_name}\n"]

        if progress_summary:
            prompt_parts.append(f"## 历史学习摘要\n\n{progress_summary}\n")

        prompt_parts.append(f"## 学习记录（共 {len(messages)} 条消息）\n\n{formatted_messages}\n")
        prompt_parts.append("\n请分析以上学习记录，生成学习报告。")

        return "\n".join(prompt_parts)

    def _format_messages(self, messages: list[dict], max_messages: int = 100) -> str:
        """格式化消息列表"""
        # 限制消息数量避免超出上下文
        if len(messages) > max_messages:
            messages = messages[-max_messages:]

        formatted = []
        for msg in messages:
            role = "用户" if msg["role"] == "user" else "助手"
            content = msg["content"]
            # 截断过长的内容
            if len(content) > 500:
                content = content[:500] + "..."
            formatted.append(f"**{role}**: {content}")

        return "\n\n".join(formatted)

    async def generate_summary(
        self,
        messages: list[dict],
        previous_summary: Optional[str] = None,
    ) -> dict:
        """
        生成进度摘要（用于增量分析）
        
        Returns:
            包含 summary, topics_covered, knowledge_gaps 的字典
        """
        system_prompt = """你是一个学习分析助手。请分析用户的学习记录，生成一个简洁的进度摘要。

输出要求（JSON 格式）：
{
    "summary": "200字以内的学习进度总结",
    "topics_covered": ["主题1", "主题2", ...],
    "knowledge_gaps": ["盲点1", "盲点2", ...]
}

注意：
- summary 要简洁，控制在 200 字以内
- topics_covered 列出主要学习主题（最多 10 个）
- knowledge_gaps 列出识别到的知识盲点（最多 5 个）
- 只输出 JSON，不要其他内容"""

        formatted_messages = self._format_messages(messages, max_messages=50)

        user_prompt = ""
        if previous_summary:
            user_prompt += f"## 之前的进度摘要\n\n{previous_summary}\n\n"
        user_prompt += f"## 新增学习记录\n\n{formatted_messages}\n\n请生成更新后的进度摘要。"

        try:
            response = await self._client.chat.completions.create(
                model=self._model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.5,
                max_tokens=1000,
            )

            content = response.choices[0].message.content or "{}"
            
            # 解析 JSON
            import json
            # 尝试提取 JSON 部分
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0]
            elif "```" in content:
                content = content.split("```")[1].split("```")[0]
            
            result = json.loads(content.strip())
            return {
                "summary": result.get("summary", ""),
                "topics_covered": result.get("topics_covered", []),
                "knowledge_gaps": result.get("knowledge_gaps", []),
            }

        except Exception as e:
            logger.error(f"生成进度摘要失败: {e}")
            return {
                "summary": "",
                "topics_covered": [],
                "knowledge_gaps": [],
            }
