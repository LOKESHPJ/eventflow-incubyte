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

## 4. ChatGPT history — done

The original ChatGPT conversation is linked publicly in
[`prompts/chatgpt-session.md`](../prompts/chatgpt-session.md):
<https://chatgpt.com/share/6b1b8ec7-265c-83e8-8387-10773f9d4429>.

Verify it opens in a private browser window. If the link is later disabled, export the conversation
and replace the link file with the original export.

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
- [x] ChatGPT share link added
- [ ] Form submitted
