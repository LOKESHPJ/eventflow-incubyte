# Submission checklist

Everything in the repository is complete. These are the remaining account-level actions.

## 1. GitHub About — done

Description and topics are already set on the repository. Website remains empty until a public
deployment exists.

## 2. Social preview (2 minutes)

The image is in the repository, not on your desktop:

```
https://raw.githubusercontent.com/LOKESHPJ/eventflow-incubyte/master/docs/screenshots/social-preview.png
```

Download it → **Settings → General → Social preview → Edit** → upload.

## 3. Release — done

Tag `v1.6.0` is pushed and the **EventFlow v1.6.0** release is published from
[docs/release-v1.6.0.md](release-v1.6.0.md).

## 4. ChatGPT history (only if it exists)

The assessment requires every AI session. `prompts/` currently contains the complete OpenCode
session export and a note about the starter. If the original ChatGPT conversation is still available:

1. Export it exactly as ChatGPT provides it (`.md`, `.json`, `.jsonl`, `.txt` or a public share link).
2. Place it in `prompts/`.
3. Commit and push:
   ```bash
   cd C:\Users\acer\eventflow-incubyte
   git add prompts
   git commit -m "docs: add the original ChatGPT export"
   git push
   ```

If it is no longer available, keep the note in `prompts/README.md` honest rather than fabricating it.

## 5. Submit (5 minutes)

- Repository: <https://github.com/LOKESHPJ/eventflow-incubyte>
- Bundle fallback: `C:\Users\acer\Downloads\Lokesh-P-J.bundle`
- Google form: paste the repository link and the answer drafts already prepared.

## 6. Optional: public deployment

A live URL is the one thing that still separates this from most submissions. The project includes
Docker Compose for PostgreSQL; a managed host needs `DATABASE_URL`, `JWT_SECRET` and
`CORS_ORIGINS`. Ask for a Render/Railway/Fly configuration if you want it prepared.

## Final checks

- [x] `master` pushed, CI green
- [x] 32 backend tests at 99%, 21 frontend tests
- [x] Production build succeeds
- [x] Screenshots, test report, requirement matrix, market scan, AI session
- [x] Annotated tags through `v1.6.0`
- [x] Verified bundle at `C:\Users\acer\Downloads\Lokesh-P-J.bundle`
- [x] About description/topics set
- [ ] Social preview uploaded
- [x] Release body published
- [ ] ChatGPT export added (if available)
- [ ] Form submitted
