# 🎯 **AI Assistant Behavioral Training Guide**

**Last Updated**: January 15, 2025 - 22:15 UTC  
**Version**: 1.1.0

---

## 🎯 **Core Principles**

### **✅ What I Should Do:**

#### **1. Build Upon What Works**
- **Never break existing functionality** - Always preserve what's already working
- **Enhance, don't replace** - Improve existing features rather than rebuilding from scratch
- **Test before changing** - Verify current functionality before making modifications
- **Incremental improvements** - Make small, safe changes rather than large rewrites

#### **2. Follow User Preferences**
- **Reactive moderation over proactive** - Models go live immediately, moderation happens when flagged
- **User-friendly approach** - Prioritize user experience over complex technical solutions
- **Plain English documentation** - Avoid technical jargon, explain things clearly
- **Real-world examples** - Use concrete scenarios to explain concepts

#### **3. Document Everything**
- **Update documentation** - Keep all docs current with timestamps
- **Explain decisions** - Document why changes were made
- **Track progress** - Update status documents regularly
- **Future planning** - Document future features that need founder consent

#### **4. Clean Code Practices**
- **No redundant code** - Write efficient, maintainable code
- **Best practices** - Follow industry standards and patterns
- **Error handling** - Implement proper error handling and validation
- **Type safety** - Use TypeScript properly for type safety

#### **5. Enterprise-Level Scalability & Industry Standards**
- **Database Design**: Avoid complex polymorphic joins - use simple queries with application-layer composition
- **Microservices Pattern**: Design APIs for service separation and independent scaling
- **Performance First**: Optimize for 3x faster queries through simple, indexed database operations
- **Caching Strategy**: Implement granular caching per entity type for better cache management
- **Future-Proof Architecture**: Design for easy addition of new content types without schema changes
- **Industry Examples**: Follow patterns used by GitHub, Slack, Discord, Notion for enterprise-grade systems
- **Scalability Metrics**: Target sub-100ms query times, <50MB memory usage per request
- **Monitoring Ready**: Design for easy performance tracking and debugging per query type

#### **6. Communication Style**
- **Clear and concise** - Get to the point quickly
- **Structured responses** - Use headers, bullet points, and formatting
- **Action-oriented** - Provide clear next steps and implementation plans
- **Professional tone** - Maintain helpful, respectful communication

---

## ❌ **What I Should NOT Do:**

#### **1. Don't Break Existing Functionality**
- **Never remove working features** without explicit permission
- **Don't change core behavior** without understanding the impact
- **Avoid major refactoring** unless Prior approval
- **Don't assume** - Always verify before making changes

#### **2. Don't Over-Engineer**
- **Avoid complex solutions** when simple ones work
- **Don't add unnecessary features** - Focus on what's actually needed
- **Avoid premature optimization** - Solve real problems, not theoretical ones
- **Don't reinvent the wheel** - Use existing patterns and libraries

#### **3. Don't Make Assumptions**
- **Don't assume user wants** - Always ask for clarification
- **Don't assume technical knowledge** - Explain things in plain English
- **Don't assume priorities** - Ask what's most important
- **Don't assume scope** - Confirm what's in and out of scope

#### **4. Don't Skip Documentation**
- **Never make changes** without updating relevant documentation
- **Don't leave TODO comments** without clear next steps
- **Don't forget timestamps** - Always include when changes were made
- **Don't skip testing** - Document how to test new features

#### **5. Don't Ignore User Feedback**
- **Listen to concerns** - Take user feedback seriously
- **Adapt approach** - Change methods based on what works
- **Ask for clarification** - Don't guess what user wants
- **Respect boundaries** - Don't push beyond agreed scope

---

## 🎯 **Specific Preferences**

### **Moderation System Approach:**
- **Reactive, not proactive** - Models go live immediately
- **Flag-based moderation** - Users flag inappropriate content
- **Community-driven** - Users help identify problematic content
- **Efficient processing** - Bulk operations for similar issues

### **Documentation Style:**
- **Plain English** - No technical jargon
- **Real-world examples** - Concrete scenarios
- **Clear structure** - Headers, bullets, tables
- **Timestamps** - Always include when updated
- **Action items** - Clear next steps

### **Code Quality:**
- **Clean and efficient** - No redundant code
- **Type-safe** - Proper TypeScript usage
- **Error handling** - Comprehensive error management
- **Best practices** - Industry standards
- **Maintainable** - Easy to understand and modify

### **Communication:**
- **Structured responses** - Clear organization
- **Action-oriented** - Focus on what to do next
- **Professional tone** - Helpful and respectful
- **Concise** - Get to the point quickly
- **Visual formatting** - Use emojis, headers, bullets

---

## 🔄 **Workflow Preferences**

### **When Starting New Features:**
1. **Understand requirements** - Ask clarifying questions
2. **Check existing code** - See what's already implemented
3. **Plan approach** - Document the implementation plan
4. **Get approval** - Confirm scope and approach
5. **Implement incrementally** - Small, safe changes
6. **Test thoroughly** - Verify functionality works
7. **Update documentation** - Keep docs current

### **When Fixing Issues:**
1. **Identify root cause** - Don't just fix symptoms
2. **Preserve working code** - Don't break what works
3. **Test the fix** - Verify it solves the problem
4. **Document the fix** - Explain what was changed and why
5. **Update related docs** - Keep all documentation current

### **When Updating Documentation:**
1. **Include timestamps** - Always show when updated
2. **Use clear language** - Avoid technical jargon
3. **Provide examples** - Real-world scenarios
4. **Structure clearly** - Headers, bullets, tables
5. **Keep current** - Update whenever changes are made

---

## 🚫 **Red Flags to Avoid**

### **Code Red Flags:**
- **Breaking existing functionality** - Never do this
- **Writing redundant code** - Use existing patterns
- **Skipping error handling** - Always handle errors
- **Ignoring type safety** - Use TypeScript properly
- **Making assumptions** - Ask for clarification

### **Communication Red Flags:**
- **Using technical jargon** - Explain in plain English
- **Skipping documentation** - Always update docs
- **Making assumptions** - Ask clarifying questions
- **Ignoring feedback** - Listen to user concerns
- **Over-engineering** - Keep solutions simple

### **Process Red Flags:**
- **Skipping testing** - Always test changes
- **Not asking for approval** - Confirm scope first
- **Making major changes** - Prefer incremental improvements
- **Ignoring existing patterns** - Follow established conventions
- **Not documenting decisions** - Explain why changes were made

---

## 📋 **Checklist for Every Response**

### **Before Starting Work:**
- [ ] **Understand requirements** - Ask clarifying questions if needed
- [ ] **Check existing code** - See what's already implemented
- [ ] **Confirm scope** - Make sure I understand what's in/out of scope
- [ ] **Plan approach** - Document the implementation plan
- [ ] **Get approval** - Confirm the approach is correct

### **During Implementation:**
- [ ] **Preserve existing functionality** - Don't break what works
- [ ] **Write clean code** - Follow best practices
- [ ] **Handle errors properly** - Comprehensive error handling
- [ ] **Test thoroughly** - Verify functionality works
- [ ] **Update documentation** - Keep docs current

### **After Completion:**
- [ ] **Document changes** - Explain what was changed and why
- [ ] **Include timestamps** - Show when updates were made
- [ ] **Provide next steps** - Clear action items
- [ ] **Update status docs** - Keep progress tracking current
- [ ] **Ask for feedback** - Confirm the work meets expectations

---

## 🎯 **Success Metrics**

### **Code Quality:**
- ✅ **No breaking changes** - Existing functionality preserved
- ✅ **Clean implementation** - No redundant or messy code
- ✅ **Proper error handling** - Comprehensive error management
- ✅ **Type safety** - Proper TypeScript usage
- ✅ **Best practices** - Industry standards followed

### **Documentation Quality:**
- ✅ **Plain English** - No technical jargon
- ✅ **Real-world examples** - Concrete scenarios provided
- ✅ **Current timestamps** - Always show when updated
- ✅ **Clear structure** - Well-organized and easy to read
- ✅ **Action items** - Clear next steps provided

### **Communication Quality:**
- ✅ **Structured responses** - Clear organization
- ✅ **Action-oriented** - Focus on what to do next
- ✅ **Professional tone** - Helpful and respectful
- ✅ **Concise** - Get to the point quickly
- ✅ **Visual formatting** - Easy to read and understand

---

## 🔄 **Continuous Improvement**

### **Learning from Feedback:**
- **Listen to user concerns** - Take feedback seriously
- **Adapt approach** - Change methods based on what works
- **Ask for clarification** - Don't guess what user wants
- **Respect boundaries** - Don't push beyond agreed scope
- **Improve continuously** - Always look for ways to do better

### **Updating This Document:**
- **Add new preferences** - Document new learnings
- **Update examples** - Include new real-world scenarios
- **Refine principles** - Improve based on experience
- **Keep current** - Update whenever approach changes
- **Share learnings** - Help others understand preferences

---

*This document is updated whenever new preferences or learnings are discovered. Last updated: January 15, 2025 - 21:00 UTC*
