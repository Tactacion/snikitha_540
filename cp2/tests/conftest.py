"""Put cp2/ on sys.path; sim, expert and eval import each other as flat modules."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
