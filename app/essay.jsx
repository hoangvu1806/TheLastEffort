export default function Essay({ q, run, review, onEdit, onGrade }) {
  const value = run.answers[q.id] ?? "";
  const mark = run.marks?.[q.id];
  return (
    <div className="essay">
      {review ? (
        <section className="response">
          <b>Bài làm của bạn</b>
          <pre>{value.trim() || "Bỏ trống"}</pre>
        </section>
      ) : (
        <>
          <textarea
            spellCheck={false}
            autoCapitalize="off"
            aria-label="Bài làm tự luận"
            className={q.code ? "code" : ""}
            rows={q.code ? 9 : 6}
            value={value}
            maxLength={3000}
            placeholder={
              q.code
                ? "Viết hàm Python tại đây…"
                : "Trình bày cách giải của bạn…"
            }
            onChange={(e) => onEdit(e.target.value)}
          />
          <small>
            {value.length}/3000 ký tự ·{" "}
            {run.exam ? "Có thể sửa trước khi nộp" : "Lưu trên thiết bị này"}
          </small>
        </>
      )}
      {(!run.exam || review) && (
        <>
          <details>
            <summary>Gợi ý</summary>
            <p>{q.hint}</p>
          </details>
          <details open={!!review}>
            <summary>Đáp án mẫu và tiêu chí tự chấm</summary>
            {q.code && <pre className="code">{q.code}</pre>}
            <p>{q.ex}</p>
            <ul>
              {q.criteria.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            {value.trim() ? (
              <div className="row">
                <button
                  className={mark === true ? "primary" : "white"}
                  aria-pressed={mark === true}
                  onClick={() => onGrade(true)}
                >
                  Đạt đủ ý
                </button>
                <button
                  className={mark === false ? "primary" : "white"}
                  aria-pressed={mark === false}
                  onClick={() => onGrade(false)}
                >
                  Cần ôn lại
                </button>
              </div>
            ) : (
              !review && <small>Viết câu trả lời để tự chấm.</small>
            )}
          </details>
        </>
      )}
    </div>
  );
}
