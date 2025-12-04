"""智能文档分块工具"""
import re
from dataclasses import dataclass
from typing import Optional


@dataclass
class ChunkMetadata:
    """分块元数据"""
    chunk_index: int
    section_title: Optional[str]
    start_char: int
    end_char: int


@dataclass
class TextChunk:
    """文本块"""
    content: str
    metadata: ChunkMetadata


def split_by_markdown_headers(text: str) -> list[tuple[Optional[str], str]]:
    """按Markdown标题分割文本"""
    # 匹配Markdown标题
    header_pattern = r'^(#{1,6})\s+(.+)$'
    lines = text.split('\n')
    
    sections: list[tuple[Optional[str], str]] = []
    current_title: Optional[str] = None
    current_content: list[str] = []
    
    for line in lines:
        match = re.match(header_pattern, line)
        if match:
            # 保存之前的section
            if current_content:
                sections.append((current_title, '\n'.join(current_content)))
            current_title = match.group(2).strip()
            current_content = [line]
        else:
            current_content.append(line)
    
    # 保存最后一个section
    if current_content:
        sections.append((current_title, '\n'.join(current_content)))
    
    return sections


def split_text_with_overlap(
    text: str,
    chunk_size: int = 512,
    overlap: int = 128,
) -> list[tuple[int, int]]:
    """滑动窗口分割文本，返回(start, end)位置列表"""
    if len(text) <= chunk_size:
        return [(0, len(text))]
    
    positions: list[tuple[int, int]] = []
    start = 0
    
    while start < len(text):
        end = min(start + chunk_size, len(text))
        
        # 尝试在句子边界处分割
        if end < len(text):
            # 向后查找句子结束符
            sentence_end = text.rfind('。', start, end)
            if sentence_end == -1:
                sentence_end = text.rfind('.', start, end)
            if sentence_end == -1:
                sentence_end = text.rfind('\n', start, end)
            
            if sentence_end > start + chunk_size // 2:
                end = sentence_end + 1
        
        positions.append((start, end))
        
        if end >= len(text):
            break
        
        start = end - overlap
    
    return positions


def chunk_document(
    markdown_content: str,
    chunk_size: int = 512,
    overlap: int = 128,
) -> list[TextChunk]:
    """
    智能分块文档
    
    策略:
    1. 首先按Markdown标题分割
    2. 对于长段落使用滑动窗口分割
    3. 保持语义完整性
    """
    chunks: list[TextChunk] = []
    chunk_index = 0
    global_char_offset = 0
    
    # 按标题分割
    sections = split_by_markdown_headers(markdown_content)
    
    for section_title, section_content in sections:
        section_start = markdown_content.find(section_content, global_char_offset)
        
        # 如果section内容较短，直接作为一个chunk
        if len(section_content) <= chunk_size:
            if section_content.strip():
                chunks.append(TextChunk(
                    content=section_content.strip(),
                    metadata=ChunkMetadata(
                        chunk_index=chunk_index,
                        section_title=section_title,
                        start_char=section_start,
                        end_char=section_start + len(section_content),
                    )
                ))
                chunk_index += 1
        else:
            # 对长section进行滑动窗口分割
            positions = split_text_with_overlap(section_content, chunk_size, overlap)
            for start, end in positions:
                chunk_text = section_content[start:end].strip()
                if chunk_text:
                    chunks.append(TextChunk(
                        content=chunk_text,
                        metadata=ChunkMetadata(
                            chunk_index=chunk_index,
                            section_title=section_title,
                            start_char=section_start + start,
                            end_char=section_start + end,
                        )
                    ))
                    chunk_index += 1
        
        global_char_offset = section_start + len(section_content)
    
    return chunks


def estimate_tokens(text: str) -> int:
    """估算token数量（简单估算：中文约1.5字符/token，英文约4字符/token）"""
    chinese_chars = len(re.findall(r'[\u4e00-\u9fff]', text))
    other_chars = len(text) - chinese_chars
    return int(chinese_chars / 1.5 + other_chars / 4)
