# Git Commit Workflow

## Commit Message Template

We use [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Format
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style (formatting, semicolons, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks, dependencies, build config
- `perf`: Performance improvements
- `ci`: CI/CD changes

### Scopes
Examples: `auth`, `translation`, `whisper`, `spotify`, `admin`, `api`, `client`, `server`

### Examples

**Good:**
```
feat(auth): implement Spotify OAuth flow

- Add OAuth URL generation
- Implement token exchange
- Store tokens in UserSession model

Closes #123
```

```
fix(translation): handle empty audio chunks gracefully

Return empty array instead of throwing error when
no audio data is provided.

Fixes #456
```

```
test(whisper): add unit tests for audio processing

- Test audio buffer conversion
- Test timestamp extraction
- Test error handling
```

**Bad:**
```
fix: bug fix
update code
WIP
```

## Pre-Commit Checklist

Before committing, ensure:

- [ ] Code follows style guide (run `npm run lint`)
- [ ] Code is formatted (run `npm run format`)
- [ ] Tests pass (run `npm test`)
- [ ] No console.logs left in code
- [ ] No commented-out code
- [ ] Environment variables documented
- [ ] Error handling implemented
- [ ] Security considerations addressed
- [ ] Documentation updated (if needed)

## Commit Workflow

### 1. Stage Changes
```bash
# Stage specific files
git add path/to/file.js

# Stage all changes
git add .

# Stage with patch (review changes)
git add -p
```

### 2. Review Changes
```bash
# See what will be committed
git status

# Review diff
git diff --staged
```

### 3. Commit
```bash
# Use commit template
git commit

# Or commit directly
git commit -m "feat(auth): implement Spotify OAuth flow"
```

### 4. Push
```bash
# Push to feature branch
git push origin feature/your-branch-name

# If branch doesn't exist remotely
git push -u origin feature/your-branch-name
```

## Branch Strategy

### Main Branches
- `main`: Production-ready code
- `develop`: Integration branch for features

### Supporting Branches
- `feature/<phase>-<feature-name>`: Feature development
  - Example: `feature/phase-1-express-setup`
  - Example: `feature/phase-4-spotify-oauth`
- `hotfix/<issue>`: Critical bug fixes
- `bugfix/<issue>`: Bug fixes

### Branch Naming Examples
```
feature/phase-1-express-setup
feature/phase-2-song-model
feature/phase-3-fingerprinting
feature/phase-4-spotify-mode
bugfix/translation-empty-chunk
hotfix/auth-token-expiry
```

## Pull Request Workflow

### 1. Create Feature Branch
```bash
git checkout develop
git pull origin develop
git checkout -b feature/phase-1-express-setup
```

### 2. Make Changes and Commit
```bash
# Make changes
# ... edit files ...

# Commit frequently with meaningful messages
git add .
git commit -m "feat(server): initialize Express application"
git commit -m "feat(server): add security middleware"
git commit -m "feat(server): add error handling"
```

### 3. Push and Create PR
```bash
git push origin feature/phase-1-express-setup
# Create PR on GitHub targeting develop
```

### 4. PR Description Template
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Feature
- [ ] Bug fix
- [ ] Documentation
- [ ] Refactor

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guide
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings
- [ ] Tests pass locally
```

### 5. After Review
```bash
# Make requested changes
git add .
git commit -m "fix: address review comments"
git push

# After approval, merge to develop
git checkout develop
git pull origin develop
git merge feature/phase-1-express-setup
git push origin develop
```

## Commit Frequency Guidelines

### When to Commit

**DO Commit:**
- After completing a logical unit of work
- After fixing a bug
- After adding a test
- After refactoring a function
- After updating documentation
- Before leaving for the day (WIP commits are OK)

**DON'T Commit:**
- Broken code that doesn't compile
- Code with failing tests (unless fixing tests)
- Large unrelated changes together
- Secrets or credentials
- Generated files (unless necessary)

### Commit Size

**Small Commits (Preferred):**
- One feature/function
- One bug fix
- One test file
- Easier to review
- Easier to revert
- Better git history

**Example of Good Commit Sequence:**
```
feat(server): initialize Express application
feat(server): add security middleware
feat(server): add request logging
feat(server): add global error handler
test(server): add Express app tests
```

## Squashing Commits

### When to Squash
- Multiple small commits that should be one logical change
- Fixup commits (typos, small fixes)
- Before merging to develop (optional)

### How to Squash
```bash
# Interactive rebase
git rebase -i HEAD~3

# Mark commits as 'squash' or 'fixup'
# Edit commit message
# Save and close

# Force push (only on feature branches)
git push --force-with-lease
```

## Commit Message Best Practices

### Subject Line
- Use imperative mood: "Add feature" not "Added feature"
- First letter lowercase
- No period at end
- Max 50-72 characters
- Be specific and descriptive

### Body
- Explain what and why, not how
- Wrap at 72 characters
- Use bullet points for multiple changes
- Reference issues: "Closes #123"

### Footer
- Breaking changes: `BREAKING CHANGE: description`
- Issue references: `Closes #123`, `Fixes #456`

## Examples by Phase

### Phase 0: Setup
```
chore(init): initialize monorepo structure
chore(config): add Node.js version management
docs(readme): add project description
chore(config): add editor configuration files
```

### Phase 1: Backend
```
chore(server): install Express and core dependencies
feat(server): initialize Express application
feat(server): add security middleware
feat(server): add request logging
feat(server): add global error handler
feat(server): add server entry point
```

### Phase 2: Models
```
chore(server): install MongoDB dependencies
feat(models): create Song model
feat(models): create SeoPage model
feat(models): add model validation
```

### Phase 3: Identification
```
chore(server): install fingerprinting dependencies
feat(fingerprint): create fingerprint service
feat(fingerprint): integrate AcoustID API
feat(api): create audio identification endpoint
```

## Common Mistakes to Avoid

❌ **Too vague:**
```
fix: bug
update: stuff
```

✅ **Specific:**
```
fix(translation): handle empty audio chunks gracefully
```

❌ **Too many changes:**
```
feat: add everything
```

✅ **Focused:**
```
feat(auth): implement admin login
feat(auth): add JWT middleware
feat(auth): create admin seed script
```

❌ **Present tense:**
```
feat: adds new feature
```

✅ **Imperative:**
```
feat: add new feature
```

## Git Hooks (Optional)

### Pre-commit Hook
```bash
#!/bin/sh
# .git/hooks/pre-commit

# Run linter
npm run lint

# Run tests
npm test

# Check commit message format
# (use commitlint or similar)
```

### Commit-msg Hook
```bash
#!/bin/sh
# .git/hooks/commit-msg

# Validate commit message format
# (use commitlint)
```

## Tools

### Recommended
- **commitlint**: Validate commit messages
- **husky**: Git hooks made easy
- **lint-staged**: Run linters on staged files
- **conventional-changelog**: Generate changelog from commits

### Setup Example
```bash
# Install
npm install --save-dev @commitlint/cli @commitlint/config-conventional husky lint-staged

# Configure commitlint
echo "module.exports = {extends: ['@commitlint/config-conventional']}" > commitlint.config.js

# Setup husky
npx husky install
npx husky add .husky/commit-msg 'npx --no -- commitlint --edit $1'
npx husky add .husky/pre-commit 'npx lint-staged'
```

## Summary

1. **Commit often** with small, focused changes
2. **Use conventional commits** format
3. **Write clear messages** explaining what and why
4. **Test before committing** (when possible)
5. **Review before pushing** (git diff, git status)
6. **Follow branch strategy** (feature branches from develop)
7. **Create meaningful PRs** with descriptions
8. **Keep commits atomic** (one logical change per commit)

