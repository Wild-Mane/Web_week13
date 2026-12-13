const ts=require("typescript-eslint")
module.exports=ts.config(...ts.configs.recommended,{rules:{"@typescript-eslint/no-unused-vars":["error",{argsIgnorePattern:"^_"}]}})
